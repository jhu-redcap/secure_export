(function () {
    const exportButtons = [
        'button[onclick*="Randomization/dashboard_export.php"]',
        'button[onclick*="Randomization/download_allocation_file.php"]'
    ].join(', ');
    const blockedButtons = exportButtons + ', button[data-jhu-randomization-export-blocked]';

    function disable(tooltipText) {
        // Also catch buttons rendered after page load before their inline handlers run.
        document.addEventListener('click', function (event) {
            if (event.target.closest(blockedButtons)) {
                event.preventDefault();
                event.stopImmediatePropagation();
            }
        }, true);

        document.querySelectorAll(exportButtons).forEach(function (button) {
            button.dataset.jhuRandomizationExportBlocked = '1';
            button.removeAttribute('onclick');
            button.setAttribute('aria-disabled', 'true');
            button.title = tooltipText;
            button.style.cursor = 'not-allowed';
            button.style.opacity = '0.65';

            const icon = document.createElement('i');
            icon.className = 'fa-solid fa-ban jhu-ban-icon me-1';
            icon.style.color = '#C00000';
            icon.setAttribute('aria-hidden', 'true');

            const exportIcon = button.querySelector('.fa-file-csv');
            if (exportIcon) {
                exportIcon.replaceWith(icon);
            } else {
                button.prepend(icon);
            }
        });
    }

    window.JHU_RandomizationExportRestrictions = { disable };
})();
