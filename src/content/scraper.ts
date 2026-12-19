import { PageMetadata } from '@/utils/types';
import { CURRENT_SITE } from '@/utils/site_config';

// STRICT Backend Requirement: Only these specific strings are allowed.
function getCanonicalAuthor(urlSlug: string): string {
    if (urlSlug.includes('the-bab')) return "The Báb";
    if (urlSlug.includes('bahaullah')) return "Bahá’u’lláh";
    if (urlSlug.includes('abdul-baha')) return "‘Abdu’l-Bahá";
    if (urlSlug.includes('shoghi-effendi')) return "Shoghi Effendi";
    if (urlSlug.includes('the-universal-house-of-justice')) return "Universal House of Justice";
    return "Undefined";
}

// Simple hash to turn a URL path into a stable Integer ID
// Required because DB schema enforces source_page_id as INT
function getPathHash(path: string): number {
    let hash = 0;
    if (path.length === 0) return hash;
    for (let i = 0; i < path.length; i++) {
        const char = path.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash); // Ensure positive ID
}

export function getReferenceBahaiCanonicalPath(): string {
    const pathname = window.location.pathname;
    if (/^\/(en|fa|ar)\/t\/[^/]+\/[^/]+\/[^/]+\.html$/i.test(pathname)) {
        return pathname;
    }

    // Fallback when reached via /reference?work=ldg1&language=en&pagenum=7 without URL rewrite
    const printLink = document.querySelector('#workselectionprintable a[href*="-printable.html"]') as HTMLAnchorElement | null;
    const breadCat = document.querySelector('.breadcrumb a[href*="/t/"]') as HTMLAnchorElement | null;
    const workInput = document.querySelector('#referenceForm input[name="work"]') as HTMLInputElement | null;

    if (printLink && breadCat) {
        const rawPrintHref = (printLink.getAttribute('href') || '').split('#')[0].split('?')[0].trim();
        const pageFn = rawPrintHref.replace(/-printable\.html$/i, '.html');
        const catPath = (breadCat.getAttribute('href') || '').replace(/\/+$/, '');
        const rawWork = (workInput?.value || pageFn.split('-')[0] || '').trim().toUpperCase();
        if (catPath && rawWork && pageFn.endsWith('.html')) {
            return `${catPath}/${rawWork}/${pageFn}`;
        }
    }

    return pathname;
}

function matchCanonicalFiveAuthor(rawText: string): string | null {
    const t = rawText.replace(/[\u2018\u2019`']/g, '’');
    if (/\bB[aá]b\b/i.test(t)) return "The Báb";
    if (/Bah[aá]’u’ll[aá]h/i.test(t)) return "Bahá’u’lláh";
    if (/Abdu’l-Bah[aá]/i.test(t)) return "‘Abdu’l-Bahá";
    if (/Shoghi\s+Effendi/i.test(t)) return "Shoghi Effendi";
    if (/Universal\s+House\s+of\s+Justice/i.test(t)) return "Universal House of Justice";
    return null;
}

function getReferenceBahaiAuthor(canonicalPath: string): string {
    const workInfoEl = document.querySelector('#workinfo h3.workinfovalue, #workinfo .workinfovalue');
    if (workInfoEl) {
        const infoText = (workInfoEl.textContent || '').replace(/\s+/g, ' ').trim();
        if (infoText) {
            // Keep multi-author compilations and non-canonical authors unlocked so user can choose
            if (/^(Various|Compilations?|World\s+Centre|Bah[aá][’']?[ií]\s+World\s+Centre)$/i.test(infoText)) {
                return "Undefined";
            }
            const matched = matchCanonicalFiveAuthor(infoText);
            return matched || "Undefined";
        }
    }

    const catMatch = canonicalPath.match(/^\/(?:en|fa|ar)\/t\/([^/]+)\//i);
    const cat = catMatch ? catMatch[1].toLowerCase() : '';
    if (cat === 'tb') return "The Báb";
    if (cat === 'b') return "Bahá’u’lláh";
    if (cat === 'ab') return "‘Abdu’l-Bahá";
    if (cat === 'se') return "Shoghi Effendi";
    if (cat === 'uhj') return "Universal House of Justice";
    return "Undefined";
}

function getReferenceBahaiTitle(): string {
    const h1El = document.querySelector('h1.pageTitle, #work h1');
    let bookTitle = (h1El?.textContent || '').replace(/\s+/g, ' ').trim();

    if (!bookTitle) {
        bookTitle = document.title
            .replace(/^Bah[aá]['’][ií]\s+Reference\s+Library\s*-\s*/i, '')
            .replace(/<\/?u>/gi, '')
            .split(/,\s*Pages?\s+/i)[0]
            .trim();
    }

    // Shorten verbose full-subtitle compilation headings to match canonical work titles
    if (/^Bah[ií]yyih\s+Kh[aá]num\b/i.test(bookTitle)) {
        bookTitle = "Bahíyyih Khánum";
    } else if (/^Bah[aá]['’][ií]\s+World\s+Faith\b/i.test(bookTitle)) {
        bookTitle = "Bahá’í World Faith";
    } else if (/^Arohanui:/i.test(bookTitle)) {
        bookTitle = "Arohanui: Letters to New Zealand";
    }

    const pagesEl = document.getElementById('workselectionpages');
    const pageRange = (pagesEl?.textContent || '').replace(/\s+/g, ' ').trim();
    if (bookTitle && pageRange) {
        return `${bookTitle}/${pageRange}`;
    }
    return bookTitle || "Bahá’í Reference Library";
}

function getPageAuthor(): string {
    // 1. Bahai.org Specific Extraction
    if (CURRENT_SITE.isReferenceBahaiOrg) {
        return getReferenceBahaiAuthor(getReferenceBahaiCanonicalPath());
    }
    if (CURRENT_SITE.code === 'lib') {
        const path = window.location.pathname;
        return getCanonicalAuthor(path);
    }

    // 2. MediaWiki / Standard Fallback (Bahai.works)
    const headerEl = document.getElementById('header_author_text');
    if (headerEl) {
        const text = (headerEl.textContent || "").trim();
        if (text.includes('Báb')) return "The Báb";
        if (text.includes('Bahá’u’lláh')) return "Bahá’u’lláh";
        if (text.includes('Abdu’l-Bahá')) return "‘Abdu’l-Bahá";
        if (text.includes('Shoghi Effendi')) return "Shoghi Effendi";
        if (text.includes('Universal House of Justice')) return "Universal House of Justice";
        
        const fn = headerEl.querySelector('.fn');
        return (fn?.textContent || text).trim();
    }
    
    // 3. Metadata Fallback
    const metaAuthor = document.querySelector('meta[name="author"]');
    if (metaAuthor) {
        return metaAuthor.getAttribute('content') || "Undefined";
    }

    return "Undefined";
}

export const getPageMetadata = (): PageMetadata => {
    // 1. Source Code from Config
    const sourceCode = CURRENT_SITE.code;

    // 2. Extract ID
    let pageId = 0;
    let revId = 1;

    if (CURRENT_SITE.isMediaWiki) {
        const html = document.documentElement.innerHTML;
        
        const idJsonMatch = html.match(/"wgArticleId":\s*(\d+)/);
        const idVarMatch = html.match(/wgArticleId\s*=\s*(\d+)/);
        if (idJsonMatch) pageId = parseInt(idJsonMatch[1]);
        else if (idVarMatch) pageId = parseInt(idVarMatch[1]);

        const revJsonMatch = html.match(/"wgCurRevisionId":\s*(\d+)/);
        const revVarMatch = html.match(/wgCurRevisionId\s*=\s*(\d+)/);
        if (revJsonMatch) revId = parseInt(revJsonMatch[1]);
        else if (revVarMatch) revId = parseInt(revVarMatch[1]);
    } else if (CURRENT_SITE.isReferenceBahaiOrg) {
        const canonicalPath = getReferenceBahaiCanonicalPath();
        pageId = getPathHash(canonicalPath);
    } else {
        // [UPDATE] For Bahai.org ('lib'), we now ALWAYS use the Path Hash as the ID.
        // We do NOT use the anchor hash here, because that is now stored in connected_anchors.
        // This prevents the "Leading Zero" bug in the DB 'source_page_id' column.
        pageId = getPathHash(window.location.pathname);
    }

    const titleParts = document.title.split(/ - | \| /);
    const cleanTitle = CURRENT_SITE.isReferenceBahaiOrg
        ? getReferenceBahaiTitle()
        : titleParts[0].trim();

    return {
        source_code: sourceCode,
        source_page_id: pageId,
        latest_rev_id: revId,
        url: window.location.href,
        title: cleanTitle,
        author: getPageAuthor()
    };
};
