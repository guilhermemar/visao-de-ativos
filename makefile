project = visao-de-ativos
image = node:24-alpine
port = 5173
preview_port = 4173

PERMISSION_DEV_FIX = chown -R $(shell id -u):$(shell id -g) node_modules package.json package-lock.json
PERMISSION_DIST_FIX = chown -R $(shell id -u):$(shell id -g) dist

.PHONY: init install dev-install start dev prev preview build execute

init:
	docker run -it --name $(project)_react-init --rm -w /workdir -v .:/workdir $(image) npm init

install:
	docker run --name $(project)_react-install --rm -w /workdir -v .:/workdir $(image) /bin/sh -c 'npm install $(package) $(packages) && $(PERMISSION_DEV_FIX)'

dev-install:
	docker run --name $(project)_react-dev-install --rm -w /workdir -v .:/workdir $(image) /bin/sh -c 'npm install --save-dev $(package) $(packages) && $(PERMISSION_DEV_FIX)'

start: dev

dev:
	docker run -it --name $(project)_react-dev -p $(port):$(port) --rm -w /workdir -v .:/workdir $(image) npm run dev -- --host

prev: preview

preview:
	docker run -it --name $(project)_react-preview -p $(preview_port):$(preview_port) --rm -w /workdir -v .:/workdir $(image) npm run preview -- --host

build:
	docker run --name $(project)_react-build --rm -w /workdir -v .:/workdir $(image) /bin/sh -c 'npm run build && $(PERMISSION_DIST_FIX)'

execute:
	docker run -it --name $(project)_react -p $(port):$(port) --rm -w /workdir -v .:/workdir $(image) $(command)

