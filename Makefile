# LearnDutch convenience targets. Run `make help` for the full list.

.DEFAULT_GOAL := help

# Local deploy settings live in .SETTINGS (not part of the repository).
# Values there override the defaults below; the command line overrides
# everything (e.g. `make deploy HOST=other` still works).
HOST      ?= learndutch
APP_USER  ?= learndutch
APP_DIR    = /home/$(APP_USER)/learndutch
APP_DOMAIN ?= learndutch.localhost
-include .SETTINGS

export HOST APP_USER APP_DIR APP_DOMAIN

.PHONY: help install env setup dev build lint test check start clean distclean deploy redeploy setup-server users hash-password

help: ## Show this help
	@grep -hE '^[a-zA-Z0-9_-]+:.*##' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*##"} {printf "  \033[36m%-16s\033[0m%s\n", $$1, $$2}'

install: ## Install npm dependencies
	npm install

env: ## Create .env.local from .env.example (only if missing)
	@if [ -f .env.local ]; then echo ".env.local already exists, leaving it untouched"; else cp .env.example .env.local && echo "Created .env.local — edit it, then run make dev"; fi

setup: install env ## First-time setup: dependencies + .env.local

dev: ## Run the dev server
	npm run dev

build: ## Production build (next build + Serwist service worker)
	npm run build

lint: ## Lint with ESLint
	npm run lint

test: ## Run the auth/state checks in a throwaway DATA_DIR
	@dir=$$(mktemp -d); DATA_DIR="$$dir" npx tsx scripts/test-auth.ts; rc=$$?; rm -rf "$$dir"; exit $$rc

check: lint test ## Lint + tests

start: ## Serve the production build on 127.0.0.1:3000
	npm start

clean: ## Remove build artifacts (.next, service worker, tsbuildinfo)
	rm -rf .next public/sw.js public/sw.js.map *.tsbuildinfo

distclean: clean ## clean + node_modules (never touches .data)
	rm -rf node_modules

deploy: ## Full deploy: provision + sync + build + restart
	./deploy.sh

redeploy: ## Deploy, skipping the server provisioning step
	SKIP_PROVISION=1 ./deploy.sh

setup-server: ## Only (re)provision the server (packages, linger, Caddy)
	./deploy/setup-server.sh

users: ## Account CLI: make users ARGS="list"
	node deploy/users.mjs $(ARGS)

hash-password: ## Print an AUTH_PASSWORD_HASH: make hash-password PASSWORD='...'
	node deploy/hash-password.mjs "$(PASSWORD)"