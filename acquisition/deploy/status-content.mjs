export function hasPublicLanding(html) {
  const text = html
    .replace(/<br\b[^>]*>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(?:nbsp|amp|lt|gt|quot|#39);/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text.includes('Collect rent. Reconcile cash. Close the month.');
}
