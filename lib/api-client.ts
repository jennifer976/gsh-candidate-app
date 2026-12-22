import {
  externalJobQuery,
  type PublicExternalJobFilters,
} from "@/lib/external-job-filters";
import { getApiV1BaseUrl, getMobileRegistrationKey } from "./config";
export interface ApiError {
  message: string;
  status: number;
  code?: string;
}

const DEFAULT_FETCH_TIMEOUT_MS = 45_000;

function isAbortError(e: unknown): boolean {
  if (e instanceof DOMException && e.name === "AbortError") return true;
  if (e instanceof Error && e.name === "AbortError") return true;
  return false;
}

let getToken: () => string | null = () => null;

/** Wire auth store once at startup so fetch helpers stay decoupled from Zustand internals. */
export function bindAuthTokenGetter(fn: () => string | null) {
  getToken = fn;
}

export async function apiFetchJson<T>(
  path: string,
  init?: RequestInit,
  opts?: { auth?: boolean; timeoutMs?: number },
): Promise<T> {
  const auth = opts?.auth !== false;
  const timeoutMs = opts?.timeoutMs ?? DEFAULT_FETCH_TIMEOUT_MS;
  const token = auth ? getToken() : null;
  const url = `${getApiV1BaseUrl()}${path}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const upstream = init?.signal;
  const onUpstreamAbort = () => {
    clearTimeout(timeoutId);
    controller.abort(upstream?.reason);
  };

  if (upstream) {
    if (upstream.aborted) {
      clearTimeout(timeoutId);
      throw upstream.reason ?? new Error("Request aborted");
    }
    upstream.addEventListener("abort", onUpstreamAbort, { once: true });
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init?.headers,
      },
      signal: controller.signal,
    });
  } catch (e: unknown) {
    clearTimeout(timeoutId);
    upstream?.removeEventListener("abort", onUpstreamAbort);
    if (isAbortError(e)) {
      const cancelled = upstream?.aborted === true;
      const err: ApiError = {
        message: cancelled ? "Request cancelled" : "Request timed out",
        status: 0,
      };
      throw err;
    }
    const err: ApiError = {
      message: e instanceof Error ? e.message : "Network request failed",
      status: 0,
    };
    throw err;
  }

  clearTimeout(timeoutId);
  upstream?.removeEventListener("abort", onUpstreamAbort);

  const text = await response.text();

  if (!response.ok) {
    let errorMessage = "Request failed";
    let errorCode: string | undefined;
    try {
      const errJson = JSON.parse(text) as {
        message?: string;
        error?: string;
        code?: string;
      };
      errorMessage = errJson.message || errJson.error || errorMessage;
      if (typeof errJson.code === "string" && errJson.code.length > 0) {
        errorCode = errJson.code;
      }
    } catch {
      errorMessage = text || errorMessage;
    }
    const err: ApiError = { message: errorMessage, status: response.status };
    if (errorCode) err.code = errorCode;
    throw err;
  }

  if (response.status === 204 || text.length === 0) {
    return undefined as T;
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error("Invalid JSON from server");
  }
}

export async function loginRequest(email: string, password: string) {
  return apiFetchJson<import("@/types/models").AuthResponse>(
    "/auth/login",
    {
      method: "POST",
      body: JSON.stringify({ email, password }),
    },
    { auth: false },
  );
}

export async function registerCandidate(
  email: string,
  password: string,
  /** Same as the website: true when "Don't send me marketing emails" is ticked, false when not. */
  marketingEmailsOptOut: boolean,
) {
  const mobileKey = getMobileRegistrationKey();
  return apiFetchJson<{ message: string; userId: string; email: string }>(
    "/auth/register",
    {
      method: "POST",
      body: JSON.stringify({
        email,
        password,
        userType: "candidate",
        marketingEmailsOptOut,
      }),
      headers: mobileKey ? { "X-GSH-Mobile-Key": mobileKey } : undefined,
    },
    { auth: false },
  );
}

export async function registerCandidatePushToken(
  expoPushToken: string,
  platform: "ios" | "android" | "web",
) {
  return apiFetchJson<{ ok: boolean }>("/candidate/push-token", {
    method: "POST",
    body: JSON.stringify({ expoPushToken, platform }),
  });
}

export async function resendSignupOtp(userId: string, email: string) {
  return apiFetchJson<{ message?: string }>("/auth/resend-signup-otp", {
    method: "POST",
    body: JSON.stringify({ userId, email }),
  });
}

export async function verifyOtpRequest(userId: string, code: string) {
  return apiFetchJson<import("@/types/models").AuthResponse>(
    "/auth/verify-otp",
    {
      method: "POST",
      body: JSON.stringify({ userId, code }),
    },
    { auth: false },
  );
}

export async function fetchAuthSession() {
  return apiFetchJson<import("@/types/models").AuthSessionResponse>(
    "/auth/session",
  );
}

export async function fetchOwnProfile(): Promise<Record<string, unknown>> {
  try {
    return await apiFetchJson<Record<string, unknown>>("/profile/me");
  } catch (e: unknown) {
    const err = e as ApiError;
    /** New accounts may not have a Profile row yet — backend returns 404; allow creating one in-app. */
    if (err.status === 404) {
      return {
        firstName: "",
        lastName: "",
        phoneNumber: "",
        location: "",
        linkedin_profile: "",
        profileCompletion: 0,
      };
    }
    throw e;
  }
}

export async function fetchPublicJobs(
  params: Record<string, string | number | undefined>,
) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v) !== "")
      q.append(k, String(v));
  });
  const qs = q.toString();
  return apiFetchJson<import("@/types/models").GetJobsResponse>(
    `/jobs/public${qs ? `?${qs}` : ""}`,
    undefined,
    { auth: false },
  );
}

export async function fetchPublicExternalJobListings(
  opts?: PublicExternalJobFilters,
) {
  const qs = externalJobQuery(opts);
  return apiFetchJson<
    import("@/types/models").ExternalJobListingsPublicResponse
  >(`/external-job-listings/public${qs ? `?${qs}` : ""}`, undefined, {
    auth: false,
  });
}

export async function fetchPublicExternalJobById(id: string) {
  return apiFetchJson<import("@/types/models").ExternalJobListingPublic>(
    `/external-job-listings/public/${encodeURIComponent(id)}`,
    undefined,
    { auth: false },
  );
}

export async function fetchPublicSponsorCompanies(params?: {
  q?: string;
  country?: string;
  page?: number;
  perPage?: number;
}) {
  const q = new URLSearchParams();
  if (params?.q?.trim()) q.set("q", params.q.trim());
  if (params?.country?.trim()) q.set("country", params.country.trim());
  if (params?.page != null) q.set("page", String(params.page));
  if (params?.perPage != null) q.set("perPage", String(params.perPage));
  const qs = q.toString();
  return apiFetchJson<import("@/types/models").SponsorCompanyListResponse>(
    `/sponsor-companies/public${qs ? `?${qs}` : ""}`,
    undefined,
    { auth: false },
  );
}

/** Claimed / hiring employers with optional careers-page badges. */
export async function fetchPublicEmployersDirectory(limit = 160) {
  return apiFetchJson<
    import("@/types/models").PublicEmployersDirectoryResponse
  >(
    `/jobs/public/employers?limit=${Math.min(Math.max(limit, 1), 200)}`,
    undefined,
    { auth: false },
  );
}

export async function fetchPublicSponsorCompanyBySlug(slug: string) {
  return apiFetchJson<import("@/types/models").SponsorCompanyDetailResponse>(
    `/sponsor-companies/public/${encodeURIComponent(slug)}`,
    undefined,
    { auth: false },
  );
}

export async function recordExternalApplyClick(listingId: string) {
  return apiFetchJson<{ applyUrl?: string }>(
    `/external-job-listings/public/${encodeURIComponent(listingId)}/apply-click`,
    { method: "POST" },
    { auth: false },
  );
}

export async function fetchJobById(id: string) {
  return apiFetchJson<import("@/types/models").Job>(
    `/jobs/${encodeURIComponent(id)}`,
  );
}

export async function fetchSavedJobs() {
  return apiFetchJson<import("@/types/models").SavedJobPopulated[]>(
    "/saved-jobs",
  );
}

export async function saveJob(jobId: string) {
  return apiFetchJson("/saved-jobs", {
    method: "POST",
    body: JSON.stringify({ jobId }),
  });
}

export async function unsaveJob(savedJobOrJobId: string) {
  try {
    return await apiFetchJson(
      `/saved-jobs/${encodeURIComponent(savedJobOrJobId)}`,
      {
        method: "DELETE",
      },
    );
  } catch (error: unknown) {
    const status = (error as ApiError | undefined)?.status;
    // DELETE is idempotent from the candidate UI's perspective.
    if (status === 404 || status === 410) return { message: "Already removed" };
    throw error;
  }
}

export async function applyToJob(
  jobId: string,
  coverLetter: string,
  resume: string,
  screeningAnswers: import("@/types/models").ScreeningAnswer[] = [],
  idempotencyKey?: string,
) {
  return apiFetchJson("/applications", {
    method: "POST",
    headers: idempotencyKey ? { "Idempotency-Key": idempotencyKey } : undefined,
    body: JSON.stringify({
      jobId,
      coverLetter: coverLetter.trim(),
      resume: resume.trim(),
      screeningAnswers,
    }),
  });
}

export async function fetchApplications() {
  return apiFetchJson<import("@/types/models").Application[]>("/applications");
}

export async function withdrawApplication(id: string) {
  return apiFetchJson<{ message?: string }>(
    `/applications/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
    },
  );
}

export async function updateProfile(body: Record<string, unknown>) {
  return apiFetchJson("/profile", {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

/** Multipart upload — field name `file` per API. */
export async function uploadImageFromUri(
  localUri: string,
  filename: string,
  mimeType: string,
) {
  return uploadFromUri("image", localUri, filename, mimeType);
}

export async function uploadFileFromUri(
  localUri: string,
  filename: string,
  mimeType: string,
) {
  return uploadFromUri("file", localUri, filename, mimeType);
}

async function uploadFromUri(
  kind: "file" | "image",
  localUri: string,
  filename: string,
  mimeType: string,
) {
  const token = getToken();
  if (!token) throw { message: "Not signed in", status: 401 } as ApiError;

  const url = `${getApiV1BaseUrl()}/uploads/${kind}`;
  const form = new FormData();
  form.append(kind, {
    uri: localUri,
    name: filename,
    type: mimeType || "application/octet-stream",
  } as unknown as Blob);

  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });

  const text = await response.text();
  if (!response.ok) {
    let errorMessage = "Upload failed";
    try {
      const errJson = JSON.parse(text) as { message?: string };
      errorMessage = errJson.message || errorMessage;
    } catch {
      errorMessage = text || errorMessage;
    }
    throw { message: errorMessage, status: response.status } as ApiError;
  }

  return JSON.parse(text) as import("@/types/models").UploadFileResponse;
}

// —— Messages ——

export async function fetchConversations() {
  return apiFetchJson<import("@/types/models").ConversationSummary[]>(
    "/messages/conversations",
  );
}

export async function fetchThreadMessages(conversationId: string) {
  return apiFetchJson<import("@/types/models").ThreadMessage[]>(
    `/messages/conversations/${encodeURIComponent(conversationId)}/messages`,
  );
}

export async function sendThreadMessage(conversationId: string, body: string) {
  return apiFetchJson<import("@/types/models").ThreadMessage>(
    `/messages/conversations/${encodeURIComponent(conversationId)}/messages`,
    {
      method: "POST",
      body: JSON.stringify({ body }),
    },
  );
}

// —— Candidate alerts ——

export async function fetchCandidateNotificationPrefs() {
  return apiFetchJson<import("@/types/models").CandidateNotificationPrefsDto>(
    "/candidate/notification-prefs",
  );
}

export async function patchCandidateNotificationPrefs(
  patch: Partial<import("@/types/models").CandidateNotificationPrefsDto>,
) {
  return apiFetchJson<import("@/types/models").CandidateNotificationPrefsDto>(
    "/candidate/notification-prefs",
    {
      method: "PATCH",
      body: JSON.stringify(patch),
    },
  );
}

export async function fetchJobMatches(opts?: {
  unread?: boolean;
  limit?: number;
}) {
  const q = new URLSearchParams();
  if (opts?.unread) q.set("unread", "1");
  if (opts?.limit != null) q.set("limit", String(opts.limit));
  const qs = q.toString();
  return apiFetchJson<import("@/types/models").JobMatchesResponse>(
    `/candidate/job-matches${qs ? `?${qs}` : ""}`,
  );
}

export async function fetchEmployerFollows() {
  return apiFetchJson<import("@/types/models").EmployerFollowListItem[]>(
    "/candidate/employer-follows",
  );
}

export async function createEmployerFollow(employerUserId: string) {
  return apiFetchJson<import("@/types/models").EmployerFollowListItem>(
    "/candidate/employer-follows",
    {
      method: "POST",
      body: JSON.stringify({ employerUserId }),
    },
  );
}

export async function deleteEmployerFollow(followIdOrEmployerUserId: string) {
  try {
    return await apiFetchJson<{ message: string }>(
      `/candidate/employer-follows/${encodeURIComponent(followIdOrEmployerUserId)}`,
      { method: "DELETE" },
    );
  } catch (error: unknown) {
    const status = (error as ApiError | undefined)?.status;
    if (status === 404 || status === 410)
      return { message: "Already unfollowed" };
    throw error;
  }
}

export async function markJobMatchRead(matchId: string) {
  return apiFetchJson(
    `/candidate/job-matches/${encodeURIComponent(matchId)}/read`,
    {
      method: "PATCH",
      body: "{}",
    },
  );
}

export async function markAllJobMatchesRead() {
  return apiFetchJson<{ message: string }>(
    "/candidate/job-matches/mark-all-read",
    {
      method: "POST",
      body: "{}",
    },
  );
}

export async function fetchJobSearchAlerts() {
  return apiFetchJson<import("@/types/models").JobSearchAlertDto[]>(
    "/candidate/job-search-alerts",
  );
}

export async function createJobSearchAlert(
  name: string,
  filters: Record<string, unknown>,
) {
  return apiFetchJson<import("@/types/models").JobSearchAlertDto>(
    "/candidate/job-search-alerts",
    {
      method: "POST",
      body: JSON.stringify({ name, filters }),
    },
  );
}

export async function patchJobSearchAlert(
  id: string,
  body: Partial<{
    name: string;
    isActive: boolean;
    filters: Record<string, unknown>;
  }>,
) {
  return apiFetchJson<import("@/types/models").JobSearchAlertDto>(
    `/candidate/job-search-alerts/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(body),
    },
  );
}

export async function deleteJobSearchAlert(id: string) {
  return apiFetchJson<{ message: string }>(
    `/candidate/job-search-alerts/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
    },
  );
}

// —— Candidate dashboard ——

export async function fetchCandidateDashboard() {
  return apiFetchJson<import("@/types/models").CandidateDashboardResponse>(
    "/analytics/candidate-dashboard",
  );
}

// —— In-app notification feed (bell / inbox) ——

export async function fetchNotificationFeed(opts?: {
  unreadOnly?: boolean;
  limit?: number;
  before?: string | null;
}) {
  const q = new URLSearchParams();
  if (opts?.unreadOnly) q.set("unreadOnly", "true");
  if (opts?.limit != null) q.set("limit", String(opts.limit));
  if (opts?.before) q.set("before", opts.before);
  const qs = q.toString();
  return apiFetchJson<import("@/types/models").NotificationListResponse>(
    `/notifications${qs ? `?${qs}` : ""}`,
  );
}

export async function fetchUnreadNotificationCount() {
  return apiFetchJson<{ unreadCount: number }>("/notifications/unread-count");
}

export async function markAppNotificationRead(id: string) {
  return apiFetchJson(`/notifications/${encodeURIComponent(id)}/read`, {
    method: "PATCH",
  });
}

export async function markAllAppNotificationsRead() {
  return apiFetchJson<{ modified: number }>("/notifications/mark-all-read", {
    method: "POST",
  });
}

export async function dismissAppNotification(id: string) {
  return apiFetchJson<{ message: string }>(
    `/notifications/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
    },
  );
}

// —— Feedback ——

export async function submitFeedback(body: {
  title: string;
  description: string;
  type: string;
  priority?: string;
  tags?: string[];
}) {
  return apiFetchJson("/feedback", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// —— Auth extras ——

export async function requestForgotPassword(email: string) {
  return apiFetchJson<{ message: string }>(
    "/auth/forgot-password",
    {
      method: "POST",
      body: JSON.stringify({ email }),
    },
    { auth: false },
  );
}

export async function resetPasswordWithOtp(
  email: string,
  code: string,
  newPassword: string,
) {
  return apiFetchJson<{ message: string }>(
    "/auth/reset-password",
    {
      method: "POST",
      body: JSON.stringify({ email, code, newPassword }),
    },
    { auth: false },
  );
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
) {
  return apiFetchJson("/auth/change-password", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

/** Self-service permanent deletion. The server requires password, reason, and confirmPermanent. */
export async function deleteCandidateAccount(password: string, reason: string) {
  return apiFetchJson<{ message: string }>("/auth/delete-account", {
    method: "POST",
    body: JSON.stringify({ password, reason, confirmPermanent: true }),
  });
}

// —— Partners directory ——

/** Public mobility partner directory (no auth — not the authenticated `/partners` admin list). */
export async function fetchPartners(
  params?: Record<string, string | number | undefined>,
) {
  const q = new URLSearchParams();
  Object.entries(params ?? {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v) !== "")
      q.append(k, String(v));
  });
  const qs = q.toString();
  return apiFetchJson<import("@/types/models").PartnersListResponse>(
    `/partners/directory${qs ? `?${qs}` : ""}`,
    undefined,
    { auth: false },
  );
}

export async function fetchPartnerById(id: string) {
  return apiFetchJson<import("@/types/models").PartnerDetailResponse>(
    `/partners/directory/${encodeURIComponent(id)}`,
    undefined,
    { auth: false },
  );
}

// —— Candidate practical resources & application tracker ——

export async function fetchTrackedApplications() {
  return apiFetchJson<{
    data: import("@/types/models").CandidateTrackedApplication[];
  }>("/candidate-tools/tracked-applications");
}

export async function createTrackedApplication(body: {
  companyName: string;
  roleTitle: string;
  destination?: string;
  roleUrl?: string;
  source?: string;
  stage?: import("@/types/models").TrackedApplicationStage;
  appliedAt?: string | null;
  followUpAt?: string | null;
  sponsorshipSignal?: import("@/types/models").CandidateTrackedApplication["sponsorshipSignal"];
  relocationSignal?: import("@/types/models").CandidateTrackedApplication["relocationSignal"];
  contactName?: string;
  contactEmail?: string;
  notes?: string;
  outcome?: string;
}) {
  return apiFetchJson<import("@/types/models").CandidateTrackedApplication>(
    "/candidate-tools/tracked-applications",
    { method: "POST", body: JSON.stringify(body) },
  );
}

export async function patchTrackedApplication(
  id: string,
  body: Partial<import("@/types/models").CandidateTrackedApplication>,
) {
  return apiFetchJson<import("@/types/models").CandidateTrackedApplication>(
    `/candidate-tools/tracked-applications/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify(body) },
  );
}

export async function deleteTrackedApplication(id: string) {
  return apiFetchJson<{ message: string }>(
    `/candidate-tools/tracked-applications/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
}

export async function fetchCandidateResourceSaves() {
  return apiFetchJson<{
    data: import("@/types/models").CandidateResourceSave[];
  }>("/candidate-tools/resource-saves");
}

export async function createCandidateResourceSave(body: {
  resourceSlug: string;
  title: string;
  resourceUrl?: string;
}) {
  return apiFetchJson<import("@/types/models").CandidateResourceSave>(
    "/candidate-tools/resource-saves",
    { method: "POST", body: JSON.stringify(body) },
  );
}

export async function deleteCandidateResourceSave(id: string) {
  try {
    return await apiFetchJson<{ message: string }>(
      `/candidate-tools/resource-saves/${encodeURIComponent(id)}`,
      { method: "DELETE" },
    );
  } catch (error: unknown) {
    const status = (error as ApiError | undefined)?.status;
    if (status === 404 || status === 410) return { message: "Already removed" };
    throw error;
  }
}

// —— Partner offers (referral codes) ——

export async function fetchCandidateOffers(params?: {
  page?: number;
  perPage?: number;
  q?: string;
}) {
  const q = new URLSearchParams();
  if (params?.page) q.set("page", String(params.page));
  if (params?.perPage) q.set("perPage", String(params.perPage));
  if (params?.q) q.set("q", params.q);
  const qs = q.toString();
  return apiFetchJson<import("@/types/models").ReferralCodesListResponse>(
    `/referral-codes${qs ? `?${qs}` : ""}`,
  );
}

export async function trackReferralCodeCopy(id: string) {
  return apiFetchJson(`/referral-codes/${encodeURIComponent(id)}/copy`, {
    method: "POST",
    body: "{}",
  });
}

// —— Relocation perks (dashboard affiliate offers) ——

export async function fetchRelocationPerks(
  audience: "candidate" | "employer" = "candidate",
) {
  return apiFetchJson<
    import("@/types/models").RelocationPerksDashboardResponse
  >(`/relocation-perks?audience=${audience}`);
}

export async function recordRelocationPerkClick(offerId: string, placementId: string) {
  return apiFetchJson<{ data: { id: string; destinationUrl: string } }>(
    `/relocation-perks/${encodeURIComponent(offerId)}/click`,
    { method: "POST", body: JSON.stringify({ placementId }) },
  );
}

// —— ATS assistant ——

export async function atsParseProfile(cvText: string) {
  return apiFetchJson<{ profile: Record<string, unknown> }>(
    "/candidate/ats/parse-profile",
    {
      method: "POST",
      body: JSON.stringify({ cvText }),
    },
  );
}

export async function atsAnalyze(body: {
  profile: Record<string, unknown>;
  jobDescription: string;
  country: string;
  role: string;
  locale?: import("./i18n/catalog").AppLanguage;
}) {
  return apiFetchJson<{ analysis: Record<string, unknown> }>(
    "/candidate/ats/analyze",
    {
      method: "POST",
      body: JSON.stringify(body),
    },
  );
}

// —— Candidate mobility compatibility ——

export async function fetchMyJobCompatibility(jobId: string) {
  return apiFetchJson<{ data: import("@/types/mobility").CompatibilityResult }>(
    `/compatibility/jobs/${encodeURIComponent(jobId)}/me`,
    { method: "POST", body: "{}" },
  );
}

export async function fetchMyJobsCompatibilityBatch(jobIds: string[]) {
  return apiFetchJson<{
    data:
      | Array<{
          jobId: string;
          compatibility: import("@/types/mobility").CompatibilityResult;
        }>
      | Record<string, import("@/types/mobility").CompatibilityResult>;
  }>("/compatibility/jobs/me/batch", {
    method: "POST",
    body: JSON.stringify({ jobIds: Array.from(new Set(jobIds)).slice(0, 20) }),
  });
}

export type ApplyInvite = {
  _id: string;
  listingKind: "direct" | "external";
  jobTitle: string;
  companyName?: string;
  applyUrl?: string;
  message?: string;
  status: "pending" | "accepted" | "declined";
  createdAt: string;
};

export async function fetchMyApplyInvites() {
  return apiFetchJson<{ data: ApplyInvite[] }>("/apply-invites/mine");
}

export async function fetchApplyInvite(id: string) {
  const list = await fetchMyApplyInvites();
  const invite = list.data.find((item) => item._id === id);
  if (!invite) {
    const error = Object.assign(new Error("Invite not found"), { status: 404 }) as ApiError;
    throw error;
  }
  return { data: invite };
}

export async function respondToApplyInvite(id: string, status: "accepted" | "declined") {
  return apiFetchJson<{ data: ApplyInvite }>(`/apply-invites/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

// —— Candidate Phase 6 actions ——

export async function fetchMyRelocationHelpRequests() {
  return apiFetchJson<{
    data: import("@/types/phase6").RelocationHelpRequest[];
  }>("/phase6/relocation-help/requests/mine");
}

export async function fetchMyRelocationHelpRequest(id: string) {
  const encodedId = encodeURIComponent(id);
  try {
    return await apiFetchJson<{
      data: import("@/types/phase6").RelocationHelpRequest;
    }>(`/phase6/relocation-help/requests/${encodedId}`);
  } catch (error: unknown) {
    const apiError = error as ApiError;
    if (apiError.status !== 404) throw error;
    const legacy = await fetchMyRelocationHelpRequests();
    const request = legacy.data.find((item) => item._id === id);
    if (!request) throw error;
    return { data: request };
  }
}

export async function createRelocationHelpRequest(
  body: import("@/types/phase6").RelocationHelpInput,
  requestKey?: string,
) {
  return apiFetchJson<{ data: import("@/types/phase6").RelocationHelpRequest }>(
    "/phase6/relocation-help/requests",
    {
      method: "POST",
      ...(requestKey ? { headers: { "Idempotency-Key": requestKey } } : {}),
      body: JSON.stringify(body),
    },
  );
}

export async function transitionRelocationHelpRequest(
  id: string,
  status: "withdrawn" | "closed",
) {
  return apiFetchJson<{ data: import("@/types/phase6").RelocationHelpRequest }>(
    `/phase6/relocation-help/requests/${encodeURIComponent(id)}/status`,
    { method: "PATCH", body: JSON.stringify({ status }) },
  );
}

export async function fetchCandidateAgencyIntroductions(
  status?: import("@/types/phase6").IntroductionStatus,
) {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiFetchJson<{
    data: import("@/types/phase6").CandidateAgencyIntroduction[];
    pagination: import("@/types/phase6").Phase6Pagination;
  }>(`/phase6/candidate/agency-introductions${query}`);
}

export async function fetchCandidateAgencyIntroduction(id: string) {
  return apiFetchJson<{
    data: import("@/types/phase6").CandidateAgencyIntroduction;
  }>(`/phase6/candidate/agency-introductions/${encodeURIComponent(id)}`);
}

export async function respondToCandidateAgencyIntroduction(
  id: string,
  status: "consented" | "declined",
  idempotencyKey: string,
) {
  return apiFetchJson<{
    data: import("@/types/phase6").CandidateAgencyIntroduction;
  }>(
    `/phase6/candidate/agency-introductions/${encodeURIComponent(id)}/status`,
    {
      method: "PATCH",
      headers: { "Idempotency-Key": idempotencyKey },
      body: JSON.stringify({ status }),
    },
  );
}

type CandidateJourneyEventName =
  | "global_mobility_profile_started"
  | "relocation_help_started";
const journeyEventsSent = new Set<CandidateJourneyEventName>();

/** Bounded, non-PII, action-triggered analytics. Duplicate passive captures are suppressed per app session. */
export async function recordCandidateJourneyStart(
  eventName: CandidateJourneyEventName,
): Promise<void> {
  if (journeyEventsSent.has(eventName)) return;
  journeyEventsSent.add(eventName);
  try {
    await apiFetchJson<{ ok: boolean }>("/analytics/journey-event", {
      method: "POST",
      body: JSON.stringify({
        eventName,
        metadata: { audience: "candidate", role: "candidate" },
      }),
    });
  } catch {
    journeyEventsSent.delete(eventName);
  }
}

type CandidateExtractionJourneyEvent =
  | "candidate_extraction_review_opened"
  | "candidate_extraction_review_submitted"
  | "candidate_extraction_draft_discarded";

/** Extraction telemetry is allowlisted and contains no draft IDs, field values, snippets, or profile data. */
export async function recordCandidateExtractionJourneyEvent(
  eventName: CandidateExtractionJourneyEvent,
): Promise<void> {
  const metadata =
    eventName === "candidate_extraction_review_submitted"
      ? { sourceKind: "resume", outcome: "reviewed" }
      : { sourceKind: "resume" };
  await apiFetchJson<{ ok: boolean }>("/analytics/journey-event", {
    method: "POST",
    body: JSON.stringify({ eventName, metadata }),
  }).catch(() => undefined);
}

// —— Candidate-owned governed extraction ——

export async function fetchCandidateExtractionStatus() {
  return apiFetchJson<
    import("@/types/candidate-extraction").CandidateExtractionCapability
  >("/candidate-extraction/status");
}

export async function createCandidateResumeExtractionDraft() {
  return apiFetchJson<
    import("@/types/candidate-extraction").CandidateExtractionDraft
  >(
    "/candidate-extraction/drafts",
    { method: "POST", body: JSON.stringify({ sourceKind: "resume" }) },
    { timeoutMs: 65_000 },
  );
}

export async function fetchCandidateExtractionDraft(draftId: string) {
  return apiFetchJson<
    import("@/types/candidate-extraction").CandidateExtractionDraft
  >(`/candidate-extraction/drafts/${encodeURIComponent(draftId)}`);
}

export async function reviewCandidateExtractionDraft(
  draftId: string,
  acceptedSuggestionIds: string[],
  rejectedSuggestionIds: string[],
) {
  return apiFetchJson<
    import("@/types/candidate-extraction").CandidateExtractionReviewResponse
  >(`/candidate-extraction/drafts/${encodeURIComponent(draftId)}/review`, {
    method: "POST",
    body: JSON.stringify({ acceptedSuggestionIds, rejectedSuggestionIds }),
  });
}

export async function deleteCandidateExtractionDraft(
  draftId: string,
): Promise<void> {
  await apiFetchJson<void>(
    `/candidate-extraction/drafts/${encodeURIComponent(draftId)}`,
    { method: "DELETE" },
  );
}


/** Server snooze for the finish-profile card ("Remind me later", 7 days). Best effort. */
export async function snoozeOnboardingPrompt(): Promise<void> {
  try {
    await apiFetchJson<unknown>("/candidate/onboarding/prompt-snooze", {
      method: "POST",
      body: JSON.stringify({}),
    });
  } catch {
    // The app also keeps its own 7-day snooze, so a failed call changes nothing visible.
  }
}

/* ---- Native sign-up questions (the same endpoints the website uses) ---- */

export async function fetchCandidateCategories(): Promise<unknown> {
  return apiFetchJson<unknown>("/candidate/categories", undefined, { auth: false });
}

export async function fetchOnboardingState(): Promise<import("@/lib/onboardingNative").OnboardingState> {
  return apiFetchJson("/candidate/onboarding/state");
}

export async function putOnboardingAnswer(body: {
  card: string;
  value: unknown;
}): Promise<import("@/lib/onboardingNative").OnboardingState> {
  return apiFetchJson("/candidate/onboarding/answer", { method: "PUT", body: JSON.stringify(body) });
}

export type ProfileStepRole = { scheme: string; code?: string; label: string; schemeVersion?: string };

export type ProfileStepBody = {
  role: (ProfileStepRole & { pendingApproval: boolean }) | null;
  skills: string[];
  countries: string[];
  remoteAnywhere: boolean;
  rightToWork: "needs_sponsorship" | "has_right" | "both" | null;
  optIn: boolean;
};

/** Saves the one-screen profile step, the same body the website sends. */
export async function putOnboardingProfileStep(
  body: ProfileStepBody,
): Promise<import("@/lib/onboardingNative").OnboardingState> {
  return apiFetchJson("/candidate/onboarding/profile-step", { method: "PUT", body: JSON.stringify(body) });
}

/** Titles admin has already approved, suggested beside the role library. */
export async function fetchOccupationTitles(query: string): Promise<string[]> {
  const data = await apiFetchJson<{ titles?: string[] }>(`/profile/occupation-titles?q=${encodeURIComponent(query)}`);
  return Array.isArray(data?.titles) ? data.titles : [];
}

export async function postOnboardingChoice(
  choice: "now" | "later",
): Promise<import("@/lib/onboardingNative").OnboardingState> {
  return apiFetchJson("/candidate/onboarding/choice", { method: "POST", body: JSON.stringify({ choice }) });
}
