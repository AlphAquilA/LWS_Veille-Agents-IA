import DOMPurify from 'dompurify';

/**
 * Convertit le markdown minimal (** et \n) en HTML sûr.
 * DOMPurify neutralise toute balise ou attribut malveillant.
 */
export function sanitizeHtml(text) {
  if (!text) return '';
  const html = text
    .replace(/\n/g, '<br/>')            // doit précéder le replace bold
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  return DOMPurify.sanitize(html, { ALLOWED_TAGS: ['br', 'strong'], ALLOWED_ATTR: [] });
}
