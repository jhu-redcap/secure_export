(function () {
    'use strict';

    const DEFAULT_TOOLTIP =
        'Institutional policies limit data exports/downloads to Secure Research Environments (SRE\'s). Your current IP address is not within an approved SRE IP range. Export features are disabled.';

    const DOWNLOAD_SELECTOR =
        'tr[fieldtype="file"] a.filedownloadlink[href*="DataEntry/file_download.php"], ' +
        'a.filedownloadlink[href*="DataEntry/file_download.php"]';

    // Scope Send-It to file upload containers, not unrelated REDCap sharing links.
    const SENDIT_SELECTOR = '.fileupload-container .sendit-lnk a';

    function isSendItLink(link) {
        return !!link && link.tagName === 'A' && link.matches(SENDIT_SELECTOR);
    }

    function normalizeAllowedIds(allowedIds) {
        if (Array.isArray(allowedIds)) {
            return allowedIds
                .flatMap(value => String(value).split(/[\s,]+/))
                .map(value => value.trim())
                .filter(Boolean);
        }

        return String(allowedIds || '')
            .split(/[\s,]+/)
            .map(value => value.trim())
            .filter(Boolean);
    }

    function getDocumentId(link) {
        if (!link) return null;

        // Send-It passes the document ID as its first argument (e.g. popupSendIt(80,3)).
        if (isSendItLink(link)) {
            const handler = link.getAttribute('onclick') || link.dataset.jhuOriginalOnclick || '';
            const match = handler.match(/\bpopupSendIt\s*\(\s*['"]?(\d+)['"]?\s*,/);
            return match ? match[1] : null;
        }

        const rawHref = link.dataset.jhuOriginalHref || link.getAttribute('href') || '';

        try {
            const url = new URL(rawHref, window.location.href);
            return url.searchParams.get('id');
        } catch (err) {
            const match = rawHref.match(/[?&]id=(\d+)/i);
            return match ? match[1] : null;
        }
    }

    function isDownloadLink(link) {
        if (!link || link.tagName !== 'A') return false;
        if (link.dataset.jhuFileUploadBlocked === '1') return true;

        const href = link.getAttribute('href') || '';
        return link.classList.contains('filedownloadlink') &&
            href.includes('DataEntry/file_download.php');
    }

    function isExemptDocument(link, allowedDocIds) {
        const docId = getDocumentId(link);
        return docId !== null && allowedDocIds.includes(String(docId));
    }

    function makeBanIcon() {
        const icon = document.createElement('i');
        icon.className = 'fa-solid fa-ban jhu-ban-icon';
        icon.style.color = '#C00000';
        icon.style.marginRight = '6px';
        icon.setAttribute('aria-hidden', 'true');
        return icon;
    }

    function decorateLink(link, tooltipText, allowedDocIds) {
        if (!link || link.dataset.jhuFileUploadBlocked === '1') return;
        if (isExemptDocument(link, allowedDocIds)) return;

        const originalHref = link.getAttribute('href') || '';
        const originalOnclick = link.getAttribute('onclick') || '';

        link.dataset.jhuFileUploadBlocked = '1';
        link.dataset.jhuOriginalHref = originalHref;
        if (originalOnclick) {
            link.dataset.jhuOriginalOnclick = originalOnclick;
        }

        link.setAttribute('title', tooltipText);
        link.setAttribute('aria-disabled', 'true');
        link.setAttribute('href', 'javascript:void(0);');
        link.removeAttribute('onclick');
        link.removeAttribute('target');

        link.classList.add('jhu-disabled-link');
        link.style.cursor = 'not-allowed';
        link.style.opacity = '0.65';
        link.style.textDecoration = 'none';

        if (!link.querySelector('.jhu-ban-icon')) {
            // Replace only the Send-It envelope; keep its translated label intact.
            const envelope = isSendItLink(link) ? link.querySelector('i.fa-envelope') : null;
            if (envelope) {
                envelope.replaceWith(makeBanIcon());
            } else {
                link.insertBefore(makeBanIcon(), link.firstChild);
            }
        }
    }

    function scanAndDecorate(tooltipText, allowedDocIds) {
        document.querySelectorAll(DOWNLOAD_SELECTOR + ", " + SENDIT_SELECTOR).forEach(function (link) {
            decorateLink(link, tooltipText, allowedDocIds);
        });
    }

    function blockEvent(e, allowedDocIds) {
        const link = e.target instanceof Element ? e.target.closest('a') : null;
        if (!isDownloadLink(link) && !isSendItLink(link)) return;
        if (isExemptDocument(link, allowedDocIds)) return;

        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        return false;
    }

    function disable(tooltipText, allowedIds) {
        const finalTooltip =
            (typeof tooltipText === 'string' && tooltipText.trim() !== '')
                ? tooltipText
                : DEFAULT_TOOLTIP;

        const allowedDocIds = normalizeAllowedIds(allowedIds);

        scanAndDecorate(finalTooltip, allowedDocIds);

        ['click', 'auxclick', 'mousedown', 'mouseup'].forEach(function (eventName) {
            document.addEventListener(eventName, function (e) {
                blockEvent(e, allowedDocIds);
            }, true);
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
                blockEvent(e, allowedDocIds);
            }
        }, true);

        const observer = new MutationObserver(function () {
            scanAndDecorate(finalTooltip, allowedDocIds);
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    window.JHU_FileUploadRestrictions = {
        disable: disable
    };
})();
