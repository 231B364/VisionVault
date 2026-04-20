# 🛡️ Secure Image Vault

**Professional client-side image encryption application with pixel-level security.**

Transform your images into unreadable noise using military-grade encryption — fully reversible, zero quality loss, entirely in your browser. Your images never leave your device.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![React](https://img.shields.io/badge/React-18.3-61dafb.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.5-blue.svg)

---

## ✨ Features

- 🔐 **Pixel-Level Encryption** - Every RGB value is mathematically transformed
- 🎯 **Zero Quality Loss** - Perfect reconstruction with the correct secret key
- 🌐 **Client-Side Only** - No server uploads, complete privacy
- ⚡ **Batch Processing** - Encrypt/decrypt multiple images simultaneously
- 🎨 **Modern UI** - Premium glassmorphism design with smooth animations
- 🌓 **Dark/Light Theme** - Elegant theme switching
- 📱 **Fully Responsive** - Works on desktop, tablet, and mobile
- 💾 **Instant Download** - Download encrypted/decrypted images individually or in bulk

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** (v18 or higher) - [Install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)
- **npm** or **bun** package manager

### Installation

```bash
# Clone the repository
git clone <YOUR_GIT_URL>

# Navigate to the project directory
cd image-lockbox-main

# Install dependencies
npm install
# or
bun install

# Start the development server
npm run dev
# or
bun run dev
```

The application will be available at `http://localhost:5173`

### Build for Production

```bash
# Create an optimized production build
npm run build

# Preview the production build
npm run preview
```

---

## 🎯 How It Works

### Encryption Process

1. **Upload Images** - Drag & drop or click to select one or more images
2. **Enter Secret Key** - Choose a strong password (you'll need this to decrypt)
3. **Click Encrypt** - Watch the real-time progress as images are processed
4. **Download** - Get your encrypted images (they look like random noise!)

### Decryption Process

1. **Upload Encrypted Images** - Select the previously encrypted images
2. **Switch to Decrypt Mode** - Toggle from Encrypt to Decrypt
3. **Enter Same Secret Key** - Use the exact key from encryption
4. **Click Decrypt** - Your original images are perfectly restored

### Security Algorithm

The application uses a **XOR-based pixel encryption** algorithm:
- Each RGB channel is XOR'd with a deterministic value derived from your secret key
- The key is hashed using a cryptographic function for consistency
- No data is stored or transmitted - everything happens in your browser

---

## 🛠️ Tech Stack

### Core Technologies

- **[React 18.3](https://react.dev/)** - Modern UI library
- **[TypeScript 5.5](https://www.typescriptlang.org/)** - Type safety
- **[Vite](https://vitejs.dev/)** - Lightning-fast build tool
- **[Tailwind CSS](https://tailwindcss.com/)** - Utility-first styling

### UI Components

- **[shadcn/ui](https://ui.shadcn.com/)** - Accessible component library
- **[Radix UI](https://www.radix-ui.com/)** - Headless component primitives
- **Custom SVG Icons** - Handcrafted icons for unique branding

### Development Tools

- **[Vitest](https://vitest.dev/)** - Unit testing framework
- **[ESLint](https://eslint.org/)** - Code linting
- **[React Router](https://reactrouter.com/)** - Client-side routing

---

## 📁 Project Structure

```
image-lockbox-main/
├── src/
│   ├── components/          # React components
│   │   ├── CustomIcons.tsx  # Custom SVG icons
│   │   ├── ThemeToggle.tsx  # Dark/light mode toggle
│   │   ├── UploadZone.tsx   # Drag & drop upload area
│   │   ├── ModeToggle.tsx   # Encrypt/decrypt mode switcher
│   │   ├── SecretKeyInput.tsx # Password input with strength indicator
│   │   ├── ProcessingProgress.tsx # Progress bar with animations
│   │   ├── ImageComparison.tsx # Before/after slider
│   │   └── ui/              # shadcn/ui components
│   ├── pages/               # Page components
│   │   ├── Index.tsx        # Main application page
│   │   └── NotFound.tsx     # 404 page
│   ├── utils/               # Utility functions
│   │   └── imageEncryption.ts # Encryption/decryption logic
│   ├── hooks/               # Custom React hooks
│   ├── lib/                 # Helper libraries
│   ├── index.css            # Global styles & design system
│   └── main.tsx             # Application entry point
├── public/                  # Static assets
├── index.html               # HTML template
└── package.json             # Dependencies
```

---

## 🎨 Design System

### Color Palette

- **Primary:** Deep purple/violet gradient (`hsl(258 90% 66%)`)
- **Success:** Emerald green (`hsl(158 64% 52%)`)
- **Glassmorphism:** 32px backdrop blur with semi-transparent backgrounds

### Typography

- **UI Text:** Inter (300-800 weights)
- **Headings:** Space Grotesk (400-700 weights)
- **Code:** Monospace font stack

### Animations

- Smooth 60fps transitions
- Micro-interactions on all interactive elements
- Staggered entrance animations
- Progressive enhancement approach

---

## 🔒 Security & Privacy

### Data Privacy

- ✅ **No server uploads** - All processing happens in your browser
- ✅ **No analytics** - We don't track your usage
- ✅ **No cookies** - No tracking mechanisms
- ✅ **No external requests** - Works completely offline after initial load

### Encryption Strength

- **Key-dependent encryption** - Different keys produce different encrypted images
- **Deterministic** - Same key always produces the same result
- **Reversible** - Perfect decryption with the correct key
- **Visual security** - Encrypted images are indistinguishable from noise

> ⚠️ **Important:** This is a demonstration application. While the encryption is mathematically sound for obfuscation, it is **not cryptographically secure** for sensitive data. Use established tools like GPG for truly sensitive files.

---

## 📸 Screenshots

### Main Interface (Dark Mode)
![Main Interface](https://via.placeholder.com/800x500/1a1a2e/8B5CF6?text=Secure+Image+Vault+Dark+Mode)

### Image Comparison Slider
![Image Comparison](https://via.placeholder.com/800x500/1a1a2e/10B981?text=Before+After+Slider)

---

## 🧪 Testing

```bash
# Run unit tests
npm run test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
```

Current test coverage focuses on the encryption/decryption algorithms to ensure mathematical correctness.

---

## 🤝 Contributing

Contributions are welcome! Here's how you can help:

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/amazing-feature`)
3. **Commit** your changes (`git commit -m 'Add amazing feature'`)
4. **Push** to the branch (`git push origin feature/amazing-feature`)
5. **Open** a Pull Request

### Development Guidelines

- Follow the existing code style
- Add tests for new features
- Update documentation as needed
- Ensure all tests pass before submitting

---

## 📝 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- **shadcn/ui** - For the beautiful component library
- **Tailwind CSS** - For the utility-first CSS framework
- **Vite** - For the blazing-fast development experience

---

## 📧 Contact & Support

- **Issues:** [GitHub Issues](https://github.com/yourusername/secure-image-vault/issues)
- **Discussions:** [GitHub Discussions](https://github.com/yourusername/secure-image-vault/discussions)

---

<div align="center">

**Built with ❤️ for privacy-conscious users**

[⬆ Back to Top](#-secure-image-vault)

</div>
