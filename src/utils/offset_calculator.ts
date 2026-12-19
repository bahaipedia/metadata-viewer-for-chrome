/**
 * Calculates the absolute start/end character indices of a DOM Range
 * relative to the main article container (#mw-content-text).
 */
import { CURRENT_SITE } from './site_config';

/**
 * Extracts clean human-readable text from a DOM Range while stripping inline
 * page-number badges (.pageNum on reference.bahai.org, .opage/.otright on bahai.works,
 * .brl-pnum/.brl-location on bahai.org/library) and wiki [edit] links (.mw-editsection),
 * without altering raw DOM character offsets used by calculateOffsets/findRangeFromOffsets.
 */
const NON_PROSE_RANGE_SELECTOR = '.pageNum, .opage, .otright, .mw-editsection, .brl-pnum, .brl-location';
const BLOCK_TAG_NAMES = new Set([
    'P', 'DIV', 'LI', 'BLOCKQUOTE', 'TR', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'SECTION', 'ARTICLE', 'PRE'
]);

export const extractCleanRangeText = (range: Range): string => {
    const frag = range.cloneContents();

    frag.querySelectorAll(NON_PROSE_RANGE_SELECTOR).forEach((el) => {
        el.replaceWith(document.createTextNode(' '));
    });

    const NL_TOKEN = '\uE000';
    frag.querySelectorAll('br').forEach((br) => {
        br.replaceWith(document.createTextNode(NL_TOKEN));
    });

    const insertBlockBreaks = (root: ParentNode) => {
        Array.from(root.childNodes).forEach((child) => {
            if (child.nodeType === Node.ELEMENT_NODE) {
                const el = child as Element;
                insertBlockBreaks(el);
                if (BLOCK_TAG_NAMES.has(el.tagName)) {
                    el.appendChild(document.createTextNode(NL_TOKEN + NL_TOKEN));
                }
            }
        });
    };
    insertBlockBreaks(frag);

    const raw = (frag.textContent || '').replace(/[\r\n\t ]+/g, ' ');
    return raw
        .split(NL_TOKEN)
        .map((line) => line.replace(/ {2,}/g, ' ').trim())
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
};

/**
 * Counts characters between `anchorNode` and `(targetNode, targetOffset)` on bahai.org/library
 * using the exact same `.brl-pnum` / `.brl-location` skip filter as `renderRelativeRange` in highlighter.ts.
 */
export const countCleanBrlRelativeChars = (
    anchorNode: Node,
    targetNode: Node,
    targetOffset: number
): number => {
    const range = document.createRange();
    range.setStartAfter(anchorNode);
    range.setEnd(targetNode, targetOffset);
    const frag = range.cloneContents();
    frag.querySelectorAll('.brl-pnum, .brl-location').forEach((el) => el.remove());
    return (frag.textContent || '').length;
};

export const calculateOffsets = (range: Range, containerSelector: string = CURRENT_SITE.contentSelector) => {
    const container = document.querySelector(containerSelector);
    if (!container) return { start: 0, end: 0 }; 

    const preSelectionRange = document.createRange();
    preSelectionRange.selectNodeContents(container);
    preSelectionRange.setEnd(range.startContainer, range.startOffset);

    const start = preSelectionRange.toString().length;
    const length = range.toString().length;

    return {
        start,
        end: start + length
    };
};

/**
 * REVERSE OPERATION:
 * Finds a text node in the DOM based on a DB character index.
 * * DEBUG MODE ENABLED
 */
export const findRangeFromOffsets = (start: number, end: number, containerSelector: string = CURRENT_SITE.contentSelector): Range | null => {
    const container = document.querySelector(containerSelector);
    if (!container) {
        console.error("Highlighter: Container not found", containerSelector);
        return null;
    }

    const range = document.createRange();
    let currentCharFieldIndex = 0;
    let startFound = false;
    let endFound = false;

    // TreeWalker flattens the DOM into a list of Text Nodes
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null);

    console.groupCollapsed(`🔍 Debug Unit [${start} - ${end}]`);
    
    let node;
    let nodeCount = 0;

    while ((node = walker.nextNode())) {
        nodeCount++;
        const textContent = node.textContent || "";
        const textLength = textContent.length;
        const nodeStartIndex = currentCharFieldIndex;
        const nodeEndIndex = currentCharFieldIndex + textLength;

        // Log the first few nodes to check for hidden "garbage" text at the start
        if (nodeCount <= 5) {
            console.log(`Node ${nodeCount}: [${nodeStartIndex}-${nodeEndIndex}] "${textContent.substring(0, 20)}..."`);
        }

        // A. FIND START
        if (!startFound && start >= nodeStartIndex && start < nodeEndIndex) {
            console.log(`✅ Start matched at global index ${start} (Node relative: ${start - nodeStartIndex})`);
            console.log(`   Node content: "${textContent}"`);
            range.setStart(node, start - nodeStartIndex);
            startFound = true;
        }

        // B. FIND END
        if (startFound && !endFound) {
            // Check if the end is within this node
            if (end > nodeStartIndex && end <= nodeEndIndex) {
                 console.log(`✅ End matched at global index ${end} (Node relative: ${end - nodeStartIndex})`);
                 range.setEnd(node, end - nodeStartIndex);
                 endFound = true;
                 break; 
            }
        }

        currentCharFieldIndex = nodeEndIndex;
    }

    if (!startFound) {
        console.error(`❌ FAILED to find START. Searched ${currentCharFieldIndex} chars total. Target was ${start}.`);
    } else if (!endFound) {
        console.error(`❌ FAILED to find END. Searched ${currentCharFieldIndex} chars total. Target was ${end}.`);
    }

    console.groupEnd();

    return (startFound && endFound) ? range : null;
};
