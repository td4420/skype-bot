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
    command: 'mute',
    exampleCommand: 'mute',
    description: 'Mute bot',
    protected: true,
  },
  {
    command: 'unmute',
    exampleCommand: 'unmute',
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
    protected: false,
  },
  {
    command: 'admin:add',
    exampleCommand: 'admin:add',
    description: 'Add new admin',
    protected: true,
  },
  {
    command: 'admin:remove',
    exampleCommand: 'admin:remove',
    description: 'Remove admin',
    protected: true,
  },
  {
    command: '--faqs',
    exampleCommand: '--faqs',
    description: 'Show list FAQs',
    protected: false,
  },
  {
    command: 'branch:up-to-date',
    exampleCommand: 'branch:up-to-date sourceBranch destinationBranch',
    description: 'Check branch is up to date with destination branch',
    protected: false,
  },
  {
    command: 'deploy',
    exampleCommand: 'deploy sourceBranch destinationBranch',
    description: 'Deploy source branch into destination branch',
    protected: false,
  }
];
