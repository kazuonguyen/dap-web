# Deploy Vite React App To GitHub And Vercel

## 1. Check Locally

```bash
npm install
npm run test
npm run build
```

The Vercel build output folder is:

```text
dist
```

## 2. Push To GitHub

Initialize git if needed:

```bash
git init
git add .
git commit -m "Initial frontend demo"
```

Create a new empty repository on GitHub, then connect and push:

```bash
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
git push -u origin main
```

## 3. Deploy On Vercel

1. Open `https://vercel.com/new`.
2. Import the GitHub repository.
3. Use these settings:

```text
Framework Preset: Vite
Install Command: npm install
Build Command: npm run build
Output Directory: dist
```

4. Click `Deploy`.

## Notes

- Do not commit `node_modules/`, `dist/`, `.vercel/`, or local cache folders.
- The static research assets are intentionally stored in `public/`, so they must be committed.
- No environment variables are required for the current frontend-only demo.
