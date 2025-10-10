# Contributing to FACE│SCIENT

Thank you for considering contributing to FACE│SCIENT! We welcome contributions from everyone.

## 🎯 Ways to Contribute

- 🐛 Report bugs
- 💡 Suggest new features
- 📝 Improve documentation
- 🔧 Submit pull requests
- ⭐ Star the repository

## 🚀 Getting Started

### 1. Fork the Repository
Click the "Fork" button at the top right of the repository page.

### 2. Clone Your Fork
```bash
git clone https://github.com/YOUR_USERNAME/face-ai-analysis.git
cd face-ai-analysis
```

### 3. Set Up Development Environment
```bash
# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Add your credentials to .env

# Run development server
npm run dev
```

## 📋 Development Guidelines

### Code Style
- Follow existing code patterns
- Use TypeScript for type safety
- Write self-documenting code
- Add comments for complex logic
- Follow React best practices

### Commit Messages
Use conventional commits format:
```
type(scope): description

[optional body]

[optional footer]
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

**Examples:**
```bash
feat(auth): add OAuth providers
fix(upload): resolve image preview issue
docs(readme): update installation steps
```

### Branch Naming
- `feature/` - New features
- `fix/` - Bug fixes
- `docs/` - Documentation updates
- `refactor/` - Code refactoring

**Examples:**
- `feature/oauth-login`
- `fix/upload-validation`
- `docs/api-documentation`

## 🔄 Pull Request Process

### 1. Create a Branch
```bash
git checkout -b feature/your-feature-name
```

### 2. Make Your Changes
- Write clean, readable code
- Follow the code style
- Test your changes
- Update documentation if needed

### 3. Commit Your Changes
```bash
git add .
git commit -m "feat(scope): description"
```

### 4. Push to Your Fork
```bash
git push origin feature/your-feature-name
```

### 5. Create Pull Request
- Go to the original repository
- Click "New Pull Request"
- Select your fork and branch
- Fill in the PR template
- Submit for review

## 📝 Pull Request Template

When creating a PR, please include:

```markdown
## Description
Brief description of what this PR does.

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
- [ ] Tests added/updated
- [ ] All tests passing
- [ ] Manual testing completed

## Checklist
- [ ] Code follows project style
- [ ] Self-review completed
- [ ] Documentation updated
- [ ] No console errors
- [ ] TypeScript compilation passes
```

## 🐛 Reporting Bugs

### Before Submitting
1. Check existing issues
2. Verify it's reproducible
3. Check if it's already fixed in `main`

### Bug Report Template
```markdown
**Describe the Bug**
Clear description of what the bug is.

**To Reproduce**
Steps to reproduce:
1. Go to '...'
2. Click on '...'
3. See error

**Expected Behavior**
What you expected to happen.

**Screenshots**
If applicable, add screenshots.

**Environment:**
- OS: [e.g., Windows 11]
- Browser: [e.g., Chrome 120]
- Version: [e.g., 2.0.0]

**Additional Context**
Any other context about the problem.
```

## 💡 Suggesting Features

### Feature Request Template
```markdown
**Feature Description**
Clear description of the feature.

**Problem It Solves**
What problem does this feature solve?

**Proposed Solution**
How would you implement this?

**Alternatives Considered**
What other solutions did you consider?

**Additional Context**
Screenshots, mockups, or examples.
```

## 🧪 Testing

### Running Tests
```bash
npm run test          # Run unit tests
npm run test:e2e      # Run E2E tests (if available)
npm run typecheck     # Check TypeScript errors
npm run lint          # Check code style
```

### Writing Tests
- Add tests for new features
- Update tests for bug fixes
- Ensure all tests pass before submitting

## 📚 Documentation

### Updating Docs
- Update README.md for user-facing changes
- Update code comments for technical changes
- Add JSDoc comments for functions
- Update CHANGELOG.md for releases

### Documentation Style
- Clear and concise
- Include examples
- Use proper markdown formatting
- Add screenshots when helpful

## 🏗️ Project Structure

```
src/
├── components/       # Reusable React components
├── contexts/         # React context providers
├── pages/            # Page components (routes)
├── services/         # API and service layers
└── App.tsx           # Main application component
```

## 🎨 Design Guidelines

- Follow Muse-inspired minimal design
- Use Tailwind CSS utilities
- Maintain consistent spacing
- Use provided color palette
- Ensure responsive design

## ⚡ Performance Guidelines

- Optimize images
- Minimize bundle size
- Use lazy loading
- Avoid unnecessary re-renders
- Profile performance

## 🔒 Security Guidelines

- Never commit API keys or secrets
- Use environment variables
- Validate user input
- Sanitize data
- Follow OWASP guidelines

## 📦 Dependencies

### Adding Dependencies
- Justify the need
- Check bundle size impact
- Verify license compatibility
- Update DEPENDENCIES.md

### Updating Dependencies
- Test thoroughly
- Check for breaking changes
- Update documentation
- Note in CHANGELOG.md

## 💬 Communication

### Getting Help
- Check documentation first
- Search existing issues
- Ask in discussions
- Be respectful and patient

### Code of Conduct
- Be respectful and inclusive
- Welcome newcomers
- Provide constructive feedback
- Follow community guidelines

## 🎉 Recognition

Contributors will be:
- Listed in CONTRIBUTORS.md
- Mentioned in release notes
- Credited in relevant documentation

## 📄 License

By contributing, you agree that your contributions will be licensed under the MIT License.

## 🙏 Thank You!

Every contribution helps make FACE│SCIENT better. We appreciate your time and effort!

---

**Questions?** Open a discussion or reach out to the maintainers.

**Happy Contributing! 🚀**
