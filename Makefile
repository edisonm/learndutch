# LearnDutch convenience targets. Run `make help` for the full list.

.DEFAULT_GOAL := help

.PHONY: help install dev dev-api build package preview lint test clean distclean

help: ## Show this help
	@grep -hE '^[a-zA-Z0-9_-]+:.*##' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*##"} {printf "  \033[36m%-16s\033[0m%s\n", $$1, $$2}'

install: ## Install npm dependencies
	npm install

dev: ## Run the Next.js dev server (proxies /api/* to npm run dev:api)
	npm run dev

dev-api: ## Run the local PHP API on 127.0.0.1:8081
	npm run dev:api

build: ## Build the static export into out/ (site + service worker + PHP API)
	npm run build

package: ## Build and create dist/learndutch-docroot.zip for cPanel File Manager
	npm run package

preview: ## Serve the static out/ directory on http://localhost:3000 (no API)
	npm run preview

lint: ## Lint with ESLint
	npm run lint

test: ## Run the PHP API tests (needs LEARNDUTCH_CONFIG and a *_test MySQL DB)
	npm run test:api

clean: ## Remove build artifacts (.next, out, dist, service worker, tsbuildinfo)
	rm -rf .next out dist public/sw.js public/sw.js.map *.tsbuildinfo

distclean: clean ## clean + node_modules
	rm -rf node_modules
