(function () {
    'use strict';

    const SELECTOR = 'button.download-files-btn, button[onclick*="DataExport/file_export_zip.php"], ' +
        'a[href*="DataExport/file_export_zip.php"], a[onclick*="DataExport/file_export_zip.php"], ' +
        '[data-jhu-report-files-blocked="1"]';
    const DEFAULT_TOOLTIP = 'Disabled. Restricted to Secure Research Environment (SRE) IP address ranges.';
    let installed = false;

    function disable(tooltipText) {
        if (installed) return;
        installed = true;
        const tooltip = typeof tooltipText === 'string' && tooltipText.trim() ? tooltipText : DEFAULT_TOOLTIP;

        // Keep the original label, but remove all native download actions.
        function decorate(element) {
            element.dataset.jhuReportFilesBlocked = '1';
            element.removeAttribute('onclick');
            element.removeAttribute('href');
            element.removeAttribute('target');
            element.setAttribute('title', tooltip);
            element.setAttribute('aria-disabled', 'true');
            element.classList.add(element.tagName === 'BUTTON' ? 'jhu-disabled-button' : 'jhu-disabled-link');
            if (element.tagName === 'BUTTON') element.type = 'button';
            if (!element.querySelector('.jhu-report-files-ban')) {
                const icon = document.createElement('i');
                icon.className = 'fa-solid fa-ban jhu-report-files-ban';
                icon.style.cssText = 'color:#C00000;margin-right:6px;';
                icon.setAttribute('aria-hidden', 'true');
                element.prepend(icon);
            }
        }

        // Capture clicks before REDCap's own handlers, even on newly rendered buttons.
        function blockEvent(event) {
            if (event.type === 'keydown' && !['Enter', ' '].includes(event.key)) return;
            const element = event.target instanceof Element && event.target.closest(SELECTOR);
            if (!element) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            decorate(element);
        }

        ['click', 'auxclick', 'keydown'].forEach(type => document.addEventListener(type, blockEvent, true));

        function scan(root) {
            if (root instanceof Element && root.matches(SELECTOR)) decorate(root);
            if (root.querySelectorAll) root.querySelectorAll(SELECTOR).forEach(decorate);
        }

        scan(document);
        // Only inspect added subtrees instead of rescanning the entire report table.
        const observer = new MutationObserver(records => {
            for (const record of records) {
                for (const node of record.addedNodes) {
                    if (node instanceof Element) scan(node);
                }
            }
        });
        observer.observe(document.body, {childList: true, subtree: true});
    }

    window.JHU_ReportFileRestrictions = {disable: disable};
})();
