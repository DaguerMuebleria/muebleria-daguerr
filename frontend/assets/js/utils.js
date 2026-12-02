function escapeHtml(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function urlWhatsApp(titulo) {
  const texto = 'Hola, Me Interesa Cotizar el Producto: ' + (titulo || '');
  return `https://wa.me/${APP_CONFIG.WHATSAPP}?text=${encodeURIComponent(texto)}`;
}
