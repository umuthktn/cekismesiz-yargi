// Açılır pencerelerde (modal) Tab tuşuyla odağın pencere dışına çıkmasını engeller.
const ODAKLANABILIR = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function odakHapsi(pencere) {
  function tab(e) {
    if (e.key !== 'Tab') return;
    const ogeler = [...pencere.querySelectorAll(ODAKLANABILIR)].filter((el) => el.offsetParent !== null);
    if (!ogeler.length) return;
    const ilk = ogeler[0];
    const son = ogeler[ogeler.length - 1];
    if (e.shiftKey && document.activeElement === ilk) {
      e.preventDefault();
      son.focus();
    } else if (!e.shiftKey && document.activeElement === son) {
      e.preventDefault();
      ilk.focus();
    }
  }
  return {
    ac(ilkOdak) {
      pencere.addEventListener('keydown', tab);
      (ilkOdak ?? pencere.querySelector(ODAKLANABILIR))?.focus();
    },
    kapat() {
      pencere.removeEventListener('keydown', tab);
    },
  };
}
