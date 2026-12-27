import {
  Dices,
  FileKey2,
  ShieldCheck,
  Hash,
  Ticket,
  Lock,
  FileText,
} from 'lucide-react';

/**
 * Every tool, in display order. The id is also the route and the name of the
 * tool's ink in src/index.css, and `engraving` is the drawing on its door (see
 * src/lib/engravings.js).
 * @type {{ id: string, title: string, desc: string, icon: React.ElementType, engraving: import('../lib/engravings').EngravingName }[]}
 */
export const TOOLS = [
  {
    id: 'password-generator',
    title: 'Password Generator',
    desc: 'Random characters, 8 to 64 of them, to your rules',
    icon: Dices,
    engraving: 'maze',
  },
  {
    id: 'passphrase-generator',
    title: 'Passphrase Generator',
    desc: 'Real words from the EFF short list, easier to remember',
    icon: FileKey2,
    engraving: 'braid',
  },
  {
    id: 'password-strength',
    title: 'Password Strength',
    desc: 'How guessable a password is, and what gives it away',
    icon: ShieldCheck,
    engraving: 'columns',
  },
  {
    id: 'hash-generator',
    title: 'Hash Generator',
    desc: 'SHA-256, SHA-384 and SHA-512 for text and files',
    icon: Hash,
    engraving: 'board',
  },
  {
    id: 'token-generator',
    title: 'Token Generator',
    desc: 'UUIDs, API keys and random tokens, one or many',
    icon: Ticket,
    engraving: 'honeycomb',
  },
  {
    id: 'encryption-tool',
    title: 'Encryption Tool',
    desc: 'Lock text with a passphrase, using AES-GCM 256-bit',
    icon: Lock,
    engraving: 'scramble',
  },
  {
    id: 'secure-notes',
    title: 'Secure Notes',
    desc: 'An encrypted notepad that stays in this browser',
    icon: FileText,
    engraving: 'sheets',
  },
];
