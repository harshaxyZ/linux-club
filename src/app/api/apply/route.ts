import { NextRequest, NextResponse } from 'next/server';
import { adminClient, getSessionUser } from '@/lib/auth';
import {
  getClientIp,
  isValidEmail,
  isValidPhone,
  isValidUrl,
  normalizeEmail,
  normalizePhone,
} from '@/lib/security';
import { rateLimitAll } from '@/lib/rate-limit';
import { resolveDeviceId } from '@/lib/device';
import { crossOriginDenied, isSameOrigin } from '@/lib/request';
import { findApplicationFor, findDuplicateApplicant, maskEmail } from '@/lib/applications';
import { applicationsAccepting, closedMessageFor, getAppSettings } from '@/lib/settings';
import {
  COURSES,
  EXTRA_LABELS,
  MAX_LANGUAGES,
  NO_LANGUAGE,
  YEARS,
  isKnownLanguage,
  needsLanguages,
  studentIdLabel,
} from '@/lib/form-options';
import {
  githubUrlFromHandle,
  isValidGithubHandle,
  isValidLinkedinHandle,
  linkedinUrlFromHandle,
  normalizeGithubHandle,
  normalizeLinkedinHandle,
} from '@/lib/handles';
import {
  effectiveEntry,
  isEntryType,
  needsRegistrationNumber,
  validateRegistrationNumber,
  validateUsn,
} from '@/lib/usn';
import { DECIDED_STATUSES, canApplicantEdit } from '@/lib/application-rules';

function bad(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(req: NextRequest) {
  try {
    if (!isSameOrigin(req)) return crossOriginDenied();

    const user = await getSessionUser();
    if (!user) return bad('Sign in required.', 401);

    // Enforced here, not just hidden in the UI: the window is what actually
    // decides whether a submission is accepted. Read fresh (no cache): the cache
    // is per isolate, so closing the window in the console would otherwise take
    // up to the TTL to reach every other instance.
    const settings = await getAppSettings(true);
    if (!applicationsAccepting(settings)) {
      return bad(closedMessageFor(settings), 403);
    }

    // Identity is anchored to the address the user proved control of (Google
    // or email OTP), never to the free-text field in the form.
    const authEmail = normalizeEmail(String(user.email ?? ''));
    if (!authEmail || !isValidEmail(authEmail)) {
      return bad('Your sign-in has no verified email address. Sign in with Google or an email code.', 403);
    }

    const ip = getClientIp(req.headers);
    const deviceId = resolveDeviceId(req.headers, req.cookies);
    const allowed = await rateLimitAll([
      { key: `apply:user:${user.id}`, limit: 5, windowMs: 60 * 60 * 1000 },
      { key: `apply:ip:${ip}`, limit: 30, windowMs: 60 * 60 * 1000 },
      deviceId ? { key: `apply:device:${deviceId}`, limit: 10, windowMs: 60 * 60 * 1000 } : null,
    ]);
    if (!allowed) {
      return bad('Too many submissions. Try again later.', 429);
    }

    const data = await req.json().catch(() => ({}));
    const fullName = String(data.fullName ?? '').trim();
    const year = String(data.year ?? '').trim();
    const section = String(data.section ?? '').trim().toUpperCase();
    const usn = String(data.usn ?? '').trim().toUpperCase();
    const courseRaw = String(data.course ?? '').trim();
    const courseOther = String(data.courseOther ?? '').trim();
    const email = normalizeEmail(String(data.email ?? ''));
    const phone = normalizePhone(String(data.phone ?? ''));
    // The form posts bare usernames; a pasted profile URL is tolerated too.
    const githubHandle = normalizeGithubHandle(String(data.githubHandle ?? data.githubUrl ?? ''));
    const linkedinHandle = normalizeLinkedinHandle(String(data.linkedinHandle ?? data.linkedinUrl ?? ''));
    const languagesInput = Array.isArray(data.languages) ? data.languages : [];
    const aboutText = String(data.aboutText ?? '').trim();
    const extraLinks = Array.isArray(data.extraLinks) ? data.extraLinks : [];
    const consent = data.consent === true;

    if (!consent) return bad('Privacy Policy and Terms acceptance required.');

    if (!fullName || fullName.length < 3 || fullName.length > 100) return bad('Full name is required (3-100 chars).');
    if (!(YEARS as readonly string[]).includes(year)) return bad('Valid academic year required.');
    if (!section || section.length > 5) return bad('Section required.');
    if (!(COURSES as readonly string[]).includes(courseRaw) && courseRaw !== 'Others') return bad('Valid branch required.');
    const course = courseRaw === 'Others' ? courseOther.slice(0, 80) : courseRaw;
    if (courseRaw === 'Others' && !course) return bad('Specify your branch.');

    // First years and lateral-entry 2nd years have no USN yet, so they give the
    // college registration number. Everyone else is checked against the VTU
    // structure: college code, the admission year implied by the academic year
    // and entry type (diploma students carry the year they joined, one later),
    // and a branch code matching the branch.
    const entry = effectiveEntry(year, isEntryType(data.entryType) ? data.entryType : 'regular');
    const idLabel = studentIdLabel(year, entry);
    const idCheck = needsRegistrationNumber(year, entry)
      ? validateRegistrationNumber(usn)
      : validateUsn(usn, year, courseRaw, entry);
    if (!idCheck.ok) return bad(idCheck.error);
    const studentId = idCheck.usn;

    if (!isValidEmail(email)) return bad('Valid email required.');
    if (email !== authEmail) {
      return bad(
        `The email on the form must match the address you signed in with (${authEmail}). Change the form email, or sign in again with ${email}.`,
        403
      );
    }
    if (!isValidPhone(phone)) return bad('Valid 10-digit mobile number required.');

    // GitHub is optional now; when given it must look like a real username so the
    // stored profile URL cannot be a broken or injected link.
    if (githubHandle && !isValidGithubHandle(githubHandle)) {
      return bad('GitHub username can only contain letters, digits and single hyphens (max 39 characters).');
    }
    if (linkedinHandle && !isValidLinkedinHandle(linkedinHandle)) {
      return bad('LinkedIn profile name looks invalid. Paste just the part after /in/.');
    }
    const githubUrl = githubHandle ? githubUrlFromHandle(githubHandle) : null;
    const linkedinUrl = linkedinHandle ? linkedinUrlFromHandle(linkedinHandle) : null;

    // Languages are asked of first years only, and the answer is required.
    let languages: string[] = [];
    if (needsLanguages(year)) {
      const cleaned: string[] = (languagesInput as unknown[])
        .map((l) => String(l ?? '').trim())
        .filter((l) => isKnownLanguage(l));
      languages = Array.from(new Set(cleaned)).slice(0, MAX_LANGUAGES);
      if (languages.length === 0) {
        return bad(`Select the languages you know, or "${NO_LANGUAGE}" if you have not started yet.`);
      }
      if (languages.includes(NO_LANGUAGE) && languages.length > 1) {
        languages = [NO_LANGUAGE];
      }
    }

    if (!aboutText || aboutText.length < 20 || aboutText.length > 1000) return bad('Statement of intent must be 20-1000 characters.');
    if (extraLinks.length > 3) return bad('Max 3 extra links.');

    const cleanExtra = extraLinks
      .slice(0, 3)
      .filter((l: unknown) => l && typeof l === 'object')
      .map((l: { label?: unknown; url?: unknown }) => ({
        label: (EXTRA_LABELS as readonly string[]).includes(String(l.label)) ? String(l.label) : 'Other',
        url: String(l.url ?? '').trim().slice(0, 300),
      }))
      .filter((l: { url: string }) => l.url === '' || isValidUrl(l.url));

    const supabase = adminClient();
    const row = {
      user_id: user.id,
      full_name: fullName.slice(0, 100),
      year,
      section: section.slice(0, 5),
      usn: studentId,
      course,
      course_other: courseOther.slice(0, 80),
      email: authEmail,
      phone,
      github_url: githubUrl,
      linkedin_url: linkedinUrl,
      languages,
      extra_links: cleanExtra,
      about_text: aboutText.slice(0, 1000),
    };

    // One application per person across login methods: Google OAuth and email
    // OTP mint different auth users for the same address, so a row is matched by
    // user_id first and then by the *verified* email, and re-linked to the
    // current user. Matching on the form email (as this route used to) let
    // anyone who typed someone else's address claim their row.
    const existing = await findApplicationFor<{ status?: string }>(supabase, user.id, authEmail, 'id,user_id,status');

    // A decision is final for the drive. Saving the form again used to write
    // status 'pending' over it, which let a rejected applicant undo the rejection.
    if (existing && !canApplicantEdit(existing.status)) {
      return bad(
        `Your application has already been ${existing.status}, so it can no longer be edited. Contact the core team if something needs correcting.`,
        409
      );
    }

    // Same person, second account. A USN or mobile number already used by a
    // different row means someone is applying twice from another email, so this
    // is refused rather than merged: a USN is not a secret, and adopting a row on
    // the strength of one would let anyone claim another student's application.
    const duplicate = await findDuplicateApplicant(supabase, {
      usn: studentId,
      phone,
      excludeId: existing?.id ?? null,
    });
    if (duplicate) {
      return bad(
        `That ${duplicate.field === 'usn' ? idLabel : 'mobile number'} is already registered on this drive under ${maskEmail(duplicate.email)}. Sign in with that account to update the application, or ask the core team if that is not you.`,
        409
      );
    }

    let dbError = null;
    if (existing) {
      // Status is left alone on edit: an `under_review` row stays under review.
      // The status filter makes the decision check atomic with the write, so a
      // reviewer deciding between the read above and this update still wins.
      const { data: updated, error } = await supabase
        .from('applications')
        .update(row)
        .eq('id', existing.id)
        .not('status', 'in', `(${DECIDED_STATUSES.join(',')})`)
        .select('id');
      dbError = error;
      if (!error && (!updated || updated.length === 0)) {
        return bad('Your application was just decided by a reviewer, so it can no longer be edited.', 409);
      }
    } else {
      const { error } = await supabase.from('applications').insert({ ...row, status: 'pending' });
      dbError = error;
    }

    if (dbError) {
      // A unique-index violation here means two submissions raced past the check
      // above. Report it as the conflict it is rather than a generic failure.
      if (dbError.code === '23505') {
        return bad(
          `That ${idLabel} or mobile number is already registered on this drive. Sign in with the account you used the first time.`,
          409
        );
      }
      console.error('Application DB write failed:', dbError.message);
      return bad('Could not save application.', 500);
    }

    // No emails on submission, by request. Reviewers watch the console, and the
    // applicant is taken straight to the WhatsApp group; the only mail the club
    // sends now is the accept or reject decision.
    return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('Application API error:', err);
    return bad('Internal error.', 500);
  }
}
