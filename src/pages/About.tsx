import { Link } from 'react-router-dom';
import { STORAGE_KEY } from '../lib/store';
import { TESTED_DATE, TESTED_ON } from '../content';
import { usePage } from '../components/ui';

export function About() {
  usePage('About & privacy');
  return (
    <article className="page">
      <h1>About &amp; privacy</h1>
      <h2>What this is</h2>
      <p>Linux Systems Lab turns a Fedora-centred learning guide into a course: a 16-week roadmap, a topic encyclopedia, interactive diagrams, labs, failure cases, interview preparation and study tools. It targets the level of a <strong>Linux systems practitioner</strong> — someone who can explain the layers, inspect them, integrate and package software, and troubleshoot across boundaries. Kernel development is a further specialisation and is not assumed.</p>
      <p>It is an independent study companion. It is not affiliated with or endorsed by the Fedora Project, Red Hat, the Linux Foundation or any project it links to.</p>
      <h2>Your data stays in your browser</h2>
      <ul>
        <li>Everything you create — progress, ratings, notes, saved items, journal, flashcard schedule, quiz scores, interview answers — is stored in this browser’s localStorage under <code>{STORAGE_KEY}</code>.</li>
        <li>There is no account, no analytics and no server-side storage. The site loads no third-party scripts or fonts; fonts are bundled.</li>
        <li>External links open the linked site in a new tab; those sites have their own policies.</li>
        <li>You can export, import or delete your data on the <Link to="/study/data">Export &amp; reset</Link> page.</li>
      </ul>
      <h2>Accuracy and versions</h2>
      <p>Commands and examples were checked on: {TESTED_ON}, on {TESTED_DATE}. Lab pages say exactly which steps were executed by the authors and which were not (for example, steps that require a VM, root, hardware events or large downloads). Tool behaviour, defaults and Fedora policies change between releases; verify against the documentation for your release.</p>
      <p>Outputs described in labs are the <em>kind</em> of result to expect, not captured output from your machine. Diagrams are simplified teaching models and say so where it matters.</p>
      <h2>Safety</h2>
      <p>The site never executes commands. Every command carries a risk label: read-only, low risk, state-changing or high risk. Anything touching PAM, SELinux policy, udev, boot configuration, kernel parameters, system services or package replacement is flagged for a disposable VM with a snapshot.</p>
      <h2>Keyboard</h2>
      <ul>
        <li><kbd>/</kbd> focuses search (when you are not typing in a field).</li>
        <li>In diagrams, arrow keys move between stages; <kbd>Home</kbd> and <kbd>End</kbd> jump to the first and last stage.</li>
        <li><kbd>Esc</kbd> closes the navigation menu on small screens.</li>
      </ul>
    </article>
  );
}
