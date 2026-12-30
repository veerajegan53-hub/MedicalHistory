import client from '../api/client.js';

/**
 * Downloads a medical document through the authenticated API client.
 * A plain <a href="..."> tag would NOT send the JWT Authorization header,
 * causing the backend's `authenticate` middleware to reject it with 401.
 * This fetches the file as a blob (with the auth header attached by the
 * axios interceptor) and triggers the browser's save dialog manually.
 */
export async function downloadDocument(documentId, fileName) {
  const response = await client.get(`/documents/${documentId}/download`, {
    responseType: 'blob',
  });
  const blob = new Blob([response.data]);
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName || 'document';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
