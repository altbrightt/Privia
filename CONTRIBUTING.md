# 🤝 Contributing to Privia

> Guidelines for contributing to the Privia project

## Table of Contents
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [Code Standards](#code-standards)
- [Making Changes](#making-changes)
- [Testing](#testing)
- [Submitting Changes](#submitting-changes)
- [Code Review Process](#code-review-process)
- [Community Guidelines](#community-guidelines)

## Getting Started

Thank you for considering contributing to Privia! We welcome contributions from everyone, whether it's:

- 🐛 Bug reports
- 💡 Feature suggestions
- 📝 Documentation improvements
- 🔧 Code contributions
- 🎨 UI/UX enhancements
- 🌍 Translations

## Development Setup

### Prerequisites

- Node.js v18+
- npm v9+
- Git
- MetaMask or compatible wallet
- Sepolia testnet ETH

### Initial Setup

```bash
# Fork the repository on GitHub
# Clone your fork
git clone https://github.com/YOUR_USERNAME/privia.git
cd privia

# Add upstream remote
git remote add upstream https://github.com/ORIGINAL_OWNER/privia.git

# Install dependencies
npm install
cd frontend && npm install && cd ..

# Copy environment files
cp .env.example .env
cp frontend/.env.example frontend/.env

# Configure your environment variables
# See DEPLOYMENT.md for details
```

### Running Locally

```bash
# Terminal 1: Start local Hardhat node
npx hardhat node

# Terminal 2: Deploy contract locally
npx hardhat run scripts/deploySecureChat.js --network localhost

# Terminal 3: Run frontend
cd frontend
npm run dev
```

### Development Workflow

```bash
# Create a new branch for your feature
git checkout -b feature/your-feature-name

# Make your changes
# ...

# Run tests
npm test

# Commit your changes
git add .
git commit -m "feat: add your feature description"

# Push to your fork
git push origin feature/your-feature-name

# Create Pull Request on GitHub
```

## Code Standards

### TypeScript/JavaScript

**Style Guide:**
- Use TypeScript for all new code
- Follow existing code style
- Use meaningful variable names
- Add comments for complex logic
- Prefer functional programming patterns

**Example:**
```typescript
// ✅ Good
const handleSendMessage = async (message: string): Promise<boolean> => {
  if (!message.trim()) return false;
  
  try {
    const encrypted = await encryptMessage(message);
    await contract.sendMessage(meetingId, encrypted);
    return true;
  } catch (error) {
    console.error('Failed to send message:', error);
    return false;
  }
};

// ❌ Bad
const send = async (m: any) => {
  const e = await enc(m);
  await c.send(id, e);
};
```

**Naming Conventions:**
- Components: `PascalCase` (e.g., `ActiveMeetingPage`)
- Functions: `camelCase` (e.g., `handleSendMessage`)
- Constants: `UPPER_SNAKE_CASE` (e.g., `MAX_MESSAGE_LENGTH`)
- Files: `PascalCase` for components, `camelCase` for utilities

### Solidity

**Style Guide:**
- Follow [Solidity Style Guide](https://docs.soliditylang.org/en/latest/style-guide.html)
- Use NatSpec comments
- Optimize for gas efficiency
- Include security checks

**Example:**
```solidity
/// @notice Creates a new instant meeting
/// @param _title The meeting title
/// @param _meetingType The type of meeting (Public/Private/Encrypted)
/// @param _requiresApproval Whether participants need approval
/// @return The ID of the created meeting
function createInstantMeeting(
    string memory _title,
    MeetingType _meetingType,
    bool _requiresApproval
) external returns (uint256) {
    require(bytes(_title).length > 0, "Title required");
    
    uint256 meetingId = meetingCount++;
    // ... implementation
    
    emit MeetingCreated(meetingId, msg.sender);
    return meetingId;
}
```

### React Components

**Structure:**
```typescript
// 1. Imports
import { useState, useEffect } from 'react';
import { useSecureChat } from '../hooks/useSecureChat';

// 2. Types/Interfaces
interface Props {
  meetingId: bigint;
  onNavigate: (page: string) => void;
}

// 3. Component
export function ComponentName({ meetingId, onNavigate }: Props) {
  // 4. Hooks
  const [state, setState] = useState<Type>(initialValue);
  const { contractFunction } = useSecureChat();
  
  // 5. Effects
  useEffect(() => {
    // effect logic
  }, [dependencies]);
  
  // 6. Handlers
  const handleAction = async () => {
    // handler logic
  };
  
  // 7. Render
  return (
    <div className="container">
      {/* JSX */}
    </div>
  );
}
```

### CSS/Tailwind

**Guidelines:**
- Use Tailwind utility classes
- Follow mobile-first approach
- Use consistent spacing scale
- Prefer composition over custom CSS

**Example:**
```tsx
// ✅ Good - Responsive, semantic, consistent
<button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50">
  Send Message
</button>

// ❌ Bad - Not responsive, inconsistent
<button style={{ padding: '8px 16px', background: '#0066ff' }}>
  Send
</button>
```

### Git Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```bash
# Format
<type>(<scope>): <subject>

# Types
feat:     New feature
fix:      Bug fix
docs:     Documentation changes
style:    Code style changes (formatting)
refactor: Code refactoring
test:     Adding/updating tests
chore:    Maintenance tasks

# Examples
feat(chat): add bulk message decryption
fix(contract): resolve approval race condition
docs(readme): update deployment instructions
style(ui): improve button hover states
refactor(hooks): simplify useSecureChat logic
test(contract): add meeting creation tests
chore(deps): update dependencies
```

## Making Changes

### Feature Development

1. **Check existing issues** - Avoid duplicate work
2. **Create issue** - Discuss your idea first
3. **Get feedback** - Wait for maintainer approval
4. **Create branch** - Use descriptive name
5. **Implement feature** - Follow code standards
6. **Add tests** - Ensure coverage
7. **Update docs** - Document new features
8. **Submit PR** - Include description

### Bug Fixes

1. **Verify bug** - Reproduce the issue
2. **Create issue** - Document the bug
3. **Create branch** - `fix/bug-description`
4. **Fix bug** - Minimal changes
5. **Add test** - Prevent regression
6. **Submit PR** - Reference issue

### Documentation

1. **Identify gap** - What's missing?
2. **Create branch** - `docs/topic-name`
3. **Write docs** - Clear and concise
4. **Add examples** - Show usage
5. **Submit PR** - Easy to review

## Testing

### Smart Contract Tests

```bash
# Run all tests
npx hardhat test

# Run specific test
npx hardhat test test/SecureChat.test.js

# Run with coverage
npx hardhat coverage

# Run with gas reporting
REPORT_GAS=true npx hardhat test
```

**Writing Tests:**
```javascript
describe("SecureChat", function () {
  it("Should create instant meeting", async function () {
    const { contract, owner } = await loadFixture(deployFixture);
    
    const tx = await contract.createInstantMeeting(
      "Test Meeting",
      0, // Public
      false
    );
    
    await expect(tx)
      .to.emit(contract, "MeetingCreated")
      .withArgs(0, owner.address);
    
    const meeting = await contract.meetings(0);
    expect(meeting.title).to.equal("Test Meeting");
  });
});
```

### Frontend Tests

```bash
# Run tests
cd frontend
npm test

# Run with coverage
npm test -- --coverage

# Run in watch mode
npm test -- --watch
```

### Manual Testing Checklist

Before submitting PR:

- [ ] Connect wallet successfully
- [ ] Create instant meeting
- [ ] Create scheduled meeting
- [ ] Join meeting
- [ ] Send encrypted message
- [ ] Decrypt message
- [ ] Decrypt all messages
- [ ] Search messages
- [ ] View participants
- [ ] Approve/reject participants (as host)
- [ ] Add co-host (as host)
- [ ] End meeting (as host)
- [ ] Leave meeting
- [ ] Test on mobile
- [ ] Test with different wallets

## Submitting Changes

### Pull Request Process

1. **Update your branch**
   ```bash
   git fetch upstream
   git rebase upstream/main
   ```

2. **Push to your fork**
   ```bash
   git push origin feature/your-feature
   ```

3. **Create Pull Request**
   - Use descriptive title
   - Reference related issues
   - Describe changes clearly
   - Add screenshots if UI changes
   - List breaking changes

### PR Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Related Issues
Fixes #123

## Changes Made
- Added X feature
- Fixed Y bug
- Updated Z documentation

## Testing
- [ ] Tests pass locally
- [ ] Added new tests
- [ ] Manual testing completed

## Screenshots
(if applicable)

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-reviewed code
- [ ] Commented complex code
- [ ] Updated documentation
- [ ] No new warnings
- [ ] Added tests
- [ ] All tests pass
```

### PR Review Checklist

Reviewers will check:

- [ ] Code quality and style
- [ ] Test coverage
- [ ] Documentation updates
- [ ] No breaking changes (or justified)
- [ ] Security considerations
- [ ] Gas optimization (for contracts)
- [ ] Mobile responsiveness (for UI)

## Code Review Process

### For Contributors

**Responding to Feedback:**
- Be open to suggestions
- Ask questions if unclear
- Make requested changes promptly
- Mark conversations as resolved
- Be patient and respectful

**Making Changes:**
```bash
# Make requested changes
git add .
git commit -m "fix: address review comments"
git push origin feature/your-feature
```

### For Reviewers

**Review Guidelines:**
- Be constructive and kind
- Explain reasoning
- Suggest alternatives
- Approve when ready
- Request changes if needed

**Review Focus:**
- Correctness
- Security
- Performance
- Maintainability
- User experience

## Community Guidelines

### Code of Conduct

We are committed to providing a welcoming and inclusive environment:

**Our Standards:**
- ✅ Be respectful and inclusive
- ✅ Welcome newcomers
- ✅ Give constructive feedback
- ✅ Focus on what's best for the community
- ✅ Show empathy

**Unacceptable Behavior:**
- ❌ Harassment or discrimination
- ❌ Trolling or insulting comments
- ❌ Personal or political attacks
- ❌ Publishing private information
- ❌ Unprofessional conduct

### Communication Channels

- **GitHub Issues**: Bug reports and feature requests
- **GitHub Discussions**: General questions and ideas
- **Pull Requests**: Code contributions
- **Twitter**: [@altbright_](https://x.com/altbright_) - Updates and announcements

### Getting Help

**Stuck? Here's how to get help:**

1. **Check documentation** - README, guides, architecture docs
2. **Search issues** - Someone may have had same problem
3. **Ask in discussions** - Community can help
4. **Create issue** - Describe problem clearly
5. **Be patient** - Maintainers are volunteers

**When Asking Questions:**
- Provide context
- Include error messages
- Share relevant code
- Describe what you tried
- Be specific

## Project Structure

```
privia/
├── contracts/          # Smart contracts
│   └── SecureChat.sol
├── scripts/           # Deployment scripts
│   └── deploySecureChat.js
├── test/             # Contract tests
├── frontend/         # React frontend
│   ├── src/
│   │   ├── pages/    # Page components
│   │   ├── hooks/    # Custom hooks
│   │   ├── components/ # Reusable components
│   │   ├── config/   # Configuration
│   │   └── utils/    # Utilities
│   └── public/       # Static assets
├── docs/             # Documentation
├── .github/          # GitHub workflows
└── README.md
```

## Development Tips

### Debugging

**Smart Contracts:**
```solidity
// Use console.log for debugging
import "hardhat/console.sol";

function debugFunction() public {
    console.log("Debug value:", someValue);
}
```

**Frontend:**
```typescript
// Use browser console
console.log('State:', state);
console.log('Props:', props);

// Use React DevTools
// Install extension and inspect components
```

### Performance

**Gas Optimization:**
- Use `calldata` instead of `memory` for external functions
- Pack structs efficiently
- Use events instead of storage when possible
- Batch operations

**Frontend Optimization:**
- Use React.memo for expensive components
- Implement virtual scrolling for long lists
- Debounce search inputs
- Lazy load routes

### Security

**Smart Contracts:**
- Always validate inputs
- Use modifiers for access control
- Follow checks-effects-interactions pattern
- Get audited before mainnet

**Frontend:**
- Validate user inputs
- Sanitize data before display
- Never expose private keys
- Use HTTPS only

## Recognition

Contributors will be:
- Listed in CONTRIBUTORS.md
- Mentioned in release notes
- Credited in documentation
- Appreciated by the community! 🎉

## Questions?

- **Technical**: Open an issue
- **General**: Start a discussion
- **Private**: Contact [@altbright_](https://x.com/altbright_)

---

**Thank you for contributing to Privia! Together we're building a more private internet. 🔐**
