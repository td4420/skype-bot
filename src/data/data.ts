export const commands = [
  {
    command: 'register',
    exampleCommand: 'register name=conversationName',
    description: 'Register conversation',
    protected: true,
  },
  {
    command: 'setup',
    exampleCommand: 'setup repo="repoLink"',
    description: 'Setup repository',
    protected: true,
  },
  {
    command: 'pull-request',
    exampleCommand: 'pull-request sourceBranch destinationBranch',
    description: 'Check list PR of sourceBranch merge into destinationBranch',
    protected: true,
  },
  {
    command: 'check:branch:invalid',
    exampleCommand: 'check:branch:invalid day=dayToCheck',
    description: 'Check list invalid branch',
    protected: true,
  },
  {
    command: 'branch:migrate',
    exampleCommand: 'branch:migrate',
    description: 'Migrate branch',
    protected: true,
  },
  {
    command: 'im mồm',
    exampleCommand: 'im mồm',
    description: 'Mute bot',
    protected: true,
  },
  {
    command: 'nói đi',
    exampleCommand: 'nói đi',
    description: 'Unmute bot',
    protected: true,
  },
  {
    command: '--admin',
    exampleCommand: '--admin',
    description: 'Show admin url',
    protected: true,
  },
  {
    command: '--help',
    exampleCommand: '--help',
    description: 'Show all command',
    protected: true,
  },
  {
    command: 'add:admin',
    exampleCommand: 'add:admin',
    description: 'Add new admin',
    protected: true,
  },
];
