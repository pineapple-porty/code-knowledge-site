import {
  GetMyProfileResponse,
  SaveMyProfileBody,
  SaveMyProfileResponse,
} from "@workspace/api-zod";

async function readError(response: Response): Promise<Error> {
  try {
    const payload: unknown = await response.json();
    if (
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof payload.error === "string"
    ) {
      return new Error(payload.error);
    }
  } catch {
    // Use the stable fallback below for non-JSON server responses.
  }

  return new Error(`Request failed (${response.status}).`);
}

export async function loadMyProfile() {
  const response = await fetch("/api/profile", { credentials: "include" });
  if (!response.ok) throw await readError(response);
  return GetMyProfileResponse.parse(await response.json());
}

export async function saveMyDisplayName(displayName: string) {
  const requestBody = SaveMyProfileBody.parse({ displayName });
  const response = await fetch("/api/profile", {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(requestBody),
  });
  if (!response.ok) throw await readError(response);
  return SaveMyProfileResponse.parse(await response.json());
}
