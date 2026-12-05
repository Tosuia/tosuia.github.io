// tracking.js – sends a GA4 "file_download" event for each calendar download.
// The file name comes from the link URL, so the HTML only needs a bare `download` attribute.
document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('.downloads a[download]').forEach(function (link) {
    link.addEventListener('click', function () {
      if (typeof gtag !== 'function') return;
      var fileName = link.getAttribute('download') ||
        decodeURIComponent(new URL(link.href).pathname.split('/').pop());
      gtag('event', 'file_download', {
        file_name: fileName,
        file_extension: fileName.split('.').pop().toLowerCase(),
        link_url: link.href
      });
    });
  });
});
