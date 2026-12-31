// Lets admin.js set up the wording and previews before the editor starts.
window.CMS_MANUAL_INIT = true;
// The curtain goes up straight away, while the editor itself is still loading.
window.ADMIN_OPENED = performance.now();
startCurtain(document.getElementById('door-curtain'));
