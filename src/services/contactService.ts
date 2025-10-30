import { getApiUrl } from '../config/api';

export interface ContactPayload {
  name: string;
  email: string;
  subject: string;
  message: string;
  honeypot?: string;
}

export interface ContactResponse {
  success: boolean;
  message?: string;
}

export async function submitContactMessage(payload: ContactPayload): Promise<ContactResponse> {
  const response = await fetch(getApiUrl('/api/contact'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    return {
      success: false,
      message: typeof errorBody?.error === 'string' ? errorBody.error : 'Failed to send message. Please try again later.',
    };
  }

  const data = await response.json().catch(() => ({}));
  return {
    success: true,
    message: typeof data?.message === 'string' ? data.message : 'Message sent successfully.',
  };
}
