// Mobil menü açma-kapama işlevi
document.addEventListener('DOMContentLoaded', function() {
    // Menü toggle butonunu seç
    const menuToggle = document.getElementById('menu-toggle');
    // Mobil menüyü seç
    const mobileMenu = document.getElementById('mobile-menu');
    
    // Menü toggle butonuna tıklama dinleyicisi ekle
    menuToggle.addEventListener('click', function() {
        // Mobil menünün görünürlüğünü değiştir
        if (mobileMenu.classList.contains('hidden')) {
            mobileMenu.classList.remove('hidden');
        } else {
            mobileMenu.classList.add('hidden');
        }
    });
});

// Mobil menü kontrolü
document.getElementById('menu-toggle').addEventListener('click', function() {
    document.getElementById('mobile-menu').classList.toggle('hidden');
});