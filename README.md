# BlockWaveLab website

[![Node.js CI](https://github.com/nafishiqbal12/website/actions/workflows/webpack.yml/badge.svg)](https://github.com/nafishiqbal12/website/actions/workflows/webpack.yml)

Source code for the BlockWaveLab website, built with React, TypeScript and Vite. Blog posts are written in MDX.

## Status

The site used to be hosted on Netlify. It is now being moved to my own AWS setup (Terraform, Docker, ECR, GitHub Actions over OIDC + SSM) in [blockwavelab-aws-devops](https://github.com/nafishiqbal12/blockwavelab-aws-devops). The site is offline until that relaunch.

## Tech stack

- React, TypeScript, Vite, Tailwind CSS
- MDX for blog posts
- Supabase client
- Build scripts that generate Open Graph images and the sitemap

## CI

Every push and pull request to `main` runs on GitHub Actions with Node.js 20 and 22: `npm ci`, typecheck, then build.

## Run locally

```bash
npm ci
npm run dev
```

Other scripts: `npm run typecheck`, `npm run lint`, `npm run build`, `npm run preview`.
