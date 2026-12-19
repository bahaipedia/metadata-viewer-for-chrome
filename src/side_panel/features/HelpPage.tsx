import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeftIcon } from '@heroicons/react/24/solid';

type HelpSection = 'overview' | 'tags' | 'label' | 'qa' | 'link';

const SECTIONS: { id: HelpSection; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'tags', label: 'Tags' },
  { id: 'label', label: 'Label' },
  { id: 'qa', label: 'Q&A' },
  { id: 'link', label: 'Link' },
];

export const HelpPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const fromPath = searchParams.get('from') || '/';

  const resolveSection = (raw: string | null): HelpSection => {
    if (raw === 'tags' || raw === 'label' || raw === 'qa' || raw === 'link' || raw === 'overview') {
      return raw;
    }
    return 'overview';
  };

  const [activeSection, setActiveSection] = useState<HelpSection>(() =>
    resolveSection(searchParams.get('section'))
  );

  useEffect(() => {
    setActiveSection(resolveSection(searchParams.get('section')));
  }, [searchParams]);

  const selectSection = (section: HelpSection) => {
    setActiveSection(section);
    setSearchParams({ section, from: fromPath }, { replace: true });
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="p-3 bg-white border-b border-slate-200 shadow-sm z-10 space-y-3 dark:bg-slate-900 dark:border-slate-800">
        <div className="flex items-center gap-2 mr-20">
          <button
            type="button"
            onClick={() => navigate(fromPath)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-800 transition-colors dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Extension Guide
          </span>
        </div>

        <div className="flex bg-slate-100 p-1 rounded-lg dark:bg-slate-800">
          {SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => selectSection(sec.id)}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                activeSection === sec.id
                  ? 'bg-white text-blue-600 shadow-sm dark:bg-slate-700 dark:text-blue-400'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {sec.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
        {activeSection === 'overview' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Welcome to the Bahá’í Text Annotation Tool
              </h3>
              <p>
                This sidebar works alongside the{' '}
                <a href="https://www.bahai.org/library/" target="_blank" rel="noreferrer" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                  Bahá’í Reference Library
                </a>{' '}
                (<code>bahai.org/library</code> &amp;{' '}
                <a href="https://reference.bahai.org/en/t/" target="_blank" rel="noreferrer" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                  <code>reference.bahai.org</code>
                </a>) and{' '}
                <a href="https://bahai.works" target="_blank" rel="noreferrer" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                  Bahai.works
                </a>{' '}
                to help you study the Writings, organize personal notes, identify works inside periodicals, pair authoritative Q&amp;A, and cross-reference related passages.
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Sample Data &amp; Signing In
              </h4>
              <p>
                Without signing in, you can browse a complete read-only <b>Sample Data</b> collection across all four tabs. Clicking any passage navigates directly to its source page and highlights it.
              </p>
              <p>
                To save your own annotations, open the <b>Settings</b> gear in the top right and sign in with your{' '}
                <a href="https://bahai.chat" target="_blank" rel="noreferrer" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                  Bahai.chat
                </a>{' '}
                account—either in one click via <b>Continue with Google</b> or with an email address and password created at{' '}
                <a href="https://bahai.chat/register" target="_blank" rel="noreferrer" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                  bahai.chat/register
                </a>
                . Once signed in, you can switch between <b>My Data</b> and <b>Sample (Read-Only)</b> or toggle <b>Light / Dark</b> appearance anytime from Settings.
              </p>
            </div>

            <div className="space-y-2 p-3 rounded-lg bg-slate-100/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Privacy, Sharing &amp; Bahai.chat AI
              </h4>
              <ul className="list-disc pl-4 space-y-1.5">
                <li>
                  <b>Tags (Tab 1) — Private (with Optional Share Link):</b> Your tags, folder hierarchy, and highlights are private to your account by default—though you can organize them in a full-page view or enable a shareable public link anytime at{' '}
                  <a href="https://bahai.chat/annotations" target="_blank" rel="noreferrer" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                    bahai.chat/annotations
                  </a>
                  . By default, your tags may also be used behind the scenes to help{' '}
                  <a href="https://bahai.chat" target="_blank" rel="noreferrer" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                    Bahai.chat
                  </a>{' '}
                  learn about the meaning of Bahá’í texts. You can opt out anytime in <b>Settings &rarr; Tags &amp; AI Learning</b>.
                </li>
                <li>
                  <b>Label, Q&amp;A, and Link (Tabs 2–4) — Publicly Shared:</b> Contributions in these three tabs are visible to every user with the extension installed and directly power search and retrieval on Bahai.chat. These collaborative tabs cannot be opted out of sharing, though you can always edit or delete your own contributions.
                </li>
              </ul>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                See our full{' '}
                <a href="https://bahai.chat/privacy" target="_blank" rel="noreferrer" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                  Privacy Policy
                </a>{' '}
                for more details.
              </p>
            </div>
          </div>
        )}

        {activeSection === 'tags' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Tags — Personal Study &amp; Taxonomy
              </h3>
              <p>
                Use the <b>Tags</b> tab to highlight meaningful passages on{' '}
                <a href="https://www.bahai.org/library/" target="_blank" rel="noreferrer" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                  bahai.org/library
                </a>
                ,{' '}
                <a href="https://reference.bahai.org/en/t/" target="_blank" rel="noreferrer" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                  reference.bahai.org
                </a>
                , or{' '}
                <a href="https://bahai.works" target="_blank" rel="noreferrer" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                  bahai.works
                </a>{' '}
                and organize them into your own hierarchical folders or flat topic list.
              </p>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                How to Use
              </h4>
              <ul className="list-disc pl-4 space-y-1.5">
                <li>
                  <b>Browse &amp; Jump:</b> Switch between <b>Taxonomy Tree</b> and <b>Flat list</b> at the top, or type in the filter box to search your tags. Expand any folder and click a snippet to jump straight to that passage on its source page.
                </li>
                <li>
                  <b>Create a Highlight:</b> While signed in, highlight any text on a supported page. Confirm the <b>Author</b> (auto-detected whenever possible), assign one or more existing tags (by typing or clicking folders in the tree) or create a new tag, and click the green checkmark to save.
                </li>
                <li>
                  <b>Organize Folders:</b> In <b>Taxonomy Tree</b> view, click the pencil button next to the filter box to enter Edit Mode. Drag and drop folders onto each other to nest sub-categories, or click any tag to rename it, move it under a parent, or delete it. Deleting a tag never deletes your highlights—they are safely moved to <b>Uncategorized</b>.
                </li>
                <li>
                  <b>Edit or Repair Highlights:</b> Click any existing highlight directly on a webpage to update its tags, delete it, or re-align its highlighted range if the source page text changed.
                </li>
              </ul>
            </div>

            <div className="p-3 rounded-lg bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-800/60 space-y-1">
              <p className="font-semibold text-blue-800 dark:text-blue-300">Web Workbench, Sharing &amp; AI Learning</p>
              <p>
                Your tags and highlights stay <b>private by default</b>. Visit{' '}
                <a href="https://bahai.chat/annotations" target="_blank" rel="noreferrer" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                  bahai.chat/annotations
                </a>{' '}
                to browse and edit your tags in a full-screen layout or generate a secret shareable URL for friends and study groups. By default, your tags may be used to help Bahai.chat’s AI learn about the meaning of Bahá’í texts; you can turn this off anytime in <b>Settings</b>.
              </p>
            </div>
          </div>
        )}

        {activeSection === 'label' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Label — Identify Works Inside Periodicals
              </h3>
              <p>
                Many historical periodicals and compilations on{' '}
                <a href="https://bahai.works" target="_blank" rel="noreferrer" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                  Bahai.works
                </a>{' '}
                (such as <i>Star of the West</i> or <i>Bahá’í News</i>) contain distinct Writings embedded inside larger issues. Use <b>Label</b> to mark the exact boundaries of individual <b>Tablets</b>, <b>Prayers</b>, <b>Talks</b>, and <b>Historical Accounts</b>.
              </p>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                How to Use
              </h4>
              <ul className="list-disc pl-4 space-y-1.5">
                <li>
                  <b>Browse &amp; Filter:</b> All labeled works are grouped by publication. Filter by work title, author, type, or text, and click any item to navigate directly to it.
                </li>
                <li>
                  <b>Current Page Drawer:</b> When viewing a page that already has labeled works, a <b>This page contains…</b> drawer appears at the bottom of the tab for quick navigation.
                </li>
                <li>
                  <b>Create, Edit &amp; Re-align:</b> While signed in, highlight a passage on a supported page, choose its <b>Author</b> and <b>Unit Type</b>, and click <b>Save Unit</b>. Click any highlight you created on the page to edit its metadata, click <b>Re-align</b> to adjust its text boundaries, or delete it.
                </li>
              </ul>
            </div>

            <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/60 space-y-1">
              <p className="font-semibold text-amber-800 dark:text-amber-300">Publicly Shared</p>
              <p>
                All labeled works are <b>publicly visible</b> to every user with the extension installed and help{' '}
                <a href="https://bahai.chat" target="_blank" rel="noreferrer" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                  Bahai.chat
                </a>{' '}
                surface hidden gems accurately.
              </p>
            </div>
          </div>
        )}

        {activeSection === 'qa' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Q&amp;A — Pair Questions with Authoritative Answers
              </h3>
              <p>
                Use <b>Q&amp;A</b> to pair specific questions with authoritative answers found in the Bahá’í Writings (for example, in <i>Some Answered Questions</i>, <i>Lights of Guidance</i>, or letters of Shoghi Effendi and the Universal House of Justice).
              </p>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                How to Use
              </h4>
              <ul className="list-disc pl-4 space-y-1.5">
                <li>
                  <b>Browse &amp; Filter:</b> Q&amp;A pairs are grouped by source book. Filter by question, answer, or book name, and click any entry to jump straight to the highlighted answer. A <b>This page contains…</b> drawer lists Q&amp;A pairs on the page you are currently reading.
                </li>
                <li>
                  <b>Create a Q&amp;A Pair:</b> While signed in, highlight an answer on a supported page (or click the <b>+</b> button next to the filter bar). Enter the question—or highlight the question text on the page and click <b>Paste Selection</b>—confirm the <b>Answer Author</b>, set the highlighted passage as the <b>Answer</b>, and click <b>Save Q&amp;A Pair</b>.
                </li>
                <li>
                  <b>Edit or Delete:</b> Click an existing Q&amp;A highlight on a webpage to view its question, or update/delete pairs you created.
                </li>
              </ul>
            </div>

            <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/60 space-y-1">
              <p className="font-semibold text-amber-800 dark:text-amber-300">Publicly Shared</p>
              <p>
                All Q&amp;A pairs are <b>publicly visible</b> to all extension users and help{' '}
                <a href="https://bahai.chat" target="_blank" rel="noreferrer" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                  Bahai.chat
                </a>{' '}
                direct readers to exact authoritative answers.
              </p>
            </div>
          </div>
        )}

        {activeSection === 'link' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Link — Connect Related Passages
              </h3>
              <p>
                Use <b>Link</b> to connect two related passages across the Writings—linking a <b>Subject</b> (origin passage) to an <b>Object</b> (target passage) with one of four relationship types: <b>Commentary on</b>, <b>Translation of</b>, <b>Refutation of</b>, or <b>Allusion to</b>.
              </p>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                How to Use
              </h4>
              <ul className="list-disc pl-4 space-y-1.5">
                <li>
                  <b>Browse &amp; Jump:</b> Links are grouped by relationship type and filterable by text, page title, or type. Click either the <b>Subject</b> or <b>Object</b> snippet to jump directly to that passage. A <b>This page contains…</b> drawer shows links connected to the current page.
                </li>
                <li>
                  <b>Link Across Pages:</b> While signed in, highlight the first passage and click <b>Set Current Selection</b> under <b>Subject</b> (or <b>Object</b>). You can safely navigate to another page or site—your staged selection stays saved while you browse. Highlight the second passage, set the other end, choose the relationship type and authors, and click <b>Create Connection</b>.
                </li>
                <li>
                  <b>Manage Links:</b> Click a linked highlight on a webpage to inspect it or delete links you created.
                </li>
              </ul>
            </div>

            <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/60 space-y-1">
              <p className="font-semibold text-amber-800 dark:text-amber-300">Publicly Shared</p>
              <p>
                All passage links are <b>publicly visible</b> to all extension users and help{' '}
                <a href="https://bahai.chat" target="_blank" rel="noreferrer" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                  Bahai.chat
                </a>{' '}
                gather commentaries, translations, and cross-references when answering questions.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
