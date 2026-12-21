type ExportType = 'epub' | 'html' | 'mobi' | 'pdf' | 'txt';

interface ExportResponse {
	error?: number | string;
	err?: number | string;
	epub_url?: string;
	html_url?: string;
	mobi_url?: string;
	pdf_url?: string;
	txt_url?: string;
	urls?: Partial<Record<ExportType, string>>;
	notes?: string[];
	info?: string;
	urlId?: string;
	fixits?: string[];
	msg?: string;
}

interface Window {
	epub: typeof epub;
}

function x(): HTMLButtonElement | null {
	const button = document.getElementById('x');
	return button instanceof HTMLButtonElement ? button : null;
}
function q(): string {
	const element = document.getElementById('q');
	const qe = element instanceof HTMLInputElement ? element : null;
	if(!qe) return '';
	return qe.value;
}
function info(): HTMLElement | null {
	return document.getElementById('i');
}
function working() {
	const element = info();
	if (element) {
		element.innerHTML = '<p class=w>Working <img class=l src="/img/loading.gif"></p>';
	}
}
function contentEncode(str: string): string {
	var p = document.createElement("p");
	p.textContent = str;
	return p.innerHTML;
}
function repeat(str: string, cnt: number): string {
	let res = '';
	for (let i = 0; i < cnt; ++i)
		res += str;
	return res;
}
function buildCodeBlockContent(str: string): string {
	str = contentEncode(str);
	let lines = str.split('\n');
	let ret = '';
	for (let i = 0; i < lines.length; ++i) {
		let spaceCount = lines[i].search(/[^ ]/);
		ret += repeat('&nbsp;', spaceCount) + lines[i].substr(spaceCount) + '<br/>';
	}
	return ret;
}
function error(msg: string, r?: XMLHttpRequest, obj?: ExportResponse | null) {
	console.log('uh-oh');
	if (obj && obj.fixits && obj.fixits.length > 0) {
		for (let i = 0; i < obj.fixits.length; ++i) {
			msg += '<br/>' + obj.fixits[i];
		}
		obj.fixits = undefined;
	}
	msg = '<p>' + msg + '</p>';

	if (obj) {
		if (typeof obj.msg === 'string') {
			msg += '<p><code>msg: ' + buildCodeBlockContent(obj.msg) + '\n</code></p>';
		}
		msg += '<p><code>' + buildCodeBlockContent(JSON.stringify(obj, null, 2) || '') + '</code></p>';
	} else if (r) {
		msg += '<p><code>' + buildCodeBlockContent(r.responseText) + '</code></p>';
	}

	const element = info();
	if (element) {
		element.innerHTML = msg;
	}
}

function extractUrls(res: ExportResponse): Partial<Record<ExportType, string>> {
	const urls: Partial<Record<ExportType, string>> = {};
	if (res.epub_url && res.epub_url.length)
		urls['epub'] = res.epub_url;
	if (res.html_url && res.html_url.length)
		urls['html'] = res.html_url;
	if (res.mobi_url && res.mobi_url.length)
		urls['mobi'] = res.mobi_url;
	if (res.pdf_url && res.pdf_url.length)
		urls['pdf'] = res.pdf_url;
	if (res.txt_url && res.txt_url.length)
		urls['txt'] = res.txt_url;

	if (!res.urls)
		return urls;

	const types: ExportType[] = ['epub', 'html', 'mobi', 'pdf', 'txt'];
	for (let i = 0; i < types.length; ++i) {
		if (res.urls[types[i]]) {
			urls[types[i]] = res.urls[types[i]];
		}
	}
	return urls;
}

function explodeNewlines(str: string): string {
	while(str.indexOf('\n') >= 0) {
		str = str.replace('\n', '<br/>');
	}
	return str;
}

function epub() {
	const button = x();
	if (!button || button.disabled)
		return;
	button.disabled = true;
	console.log('epub');
	working();
	var exportReq = new XMLHttpRequest();
	exportReq.addEventListener("load", function () {
		try {
			const res: ExportResponse | null = JSON.parse(this.responseText);
			if (!res
					|| ('error' in res && res.error != 0)
					|| ('err' in res && res.err != 0)) {
				button.disabled = false;
				return error('an error ocurred :(', this, res);
			}
			if (typeof res.info !== 'string') {
				button.disabled = false;
				return error("response was not valid :/", this, res);
			}
			let urls = extractUrls(res);
			let htmlRes = '';
			if (res.notes && res.notes.length > 0) {
				for (let i = 0; i < res.notes.length; ++i) {
					htmlRes += '<p>Note: ' + res.notes[i] + '</p>';
				}
			}
			htmlRes += '<p>' + explodeNewlines(res.info) + '</p>' +
				'<p><a href="' + urls['epub'] + '">Download as EPUB</a></p>';
			if ('html' in urls) {
				htmlRes += '<p><a href="' + urls['html'] + '">Download as zipped HTML</a></p>';
			}
			if ('mobi' in urls) {
				htmlRes += '<p><a href="' + urls['mobi'] + '">Download as MOBI (may take time to start)</a></p>';
			}
			if ('pdf' in urls) {
				htmlRes += '<p><a href="' + urls['pdf'] + '">Download as PDF (may take time to start)</a></p>';
			}
			if ('txt' in urls) {
				htmlRes += '<p><a href="' + urls['txt'] + '">Download as plain text (TXT)</a></p>';
			}
			if (res.urlId && res.urlId.length) {
				htmlRes += '<p><a href="/fic/' + res.urlId + '">Shareable link to this export</a></p>'
			}
			const element = info();
			if (element) {
				element.innerHTML = htmlRes;
			}
		} catch (e) {
			button.disabled = false;
			return error("response was not valid :/", this, null);
		}
		button.disabled = false;
	});
	const data: string | null = null;
	let id: string | null = null;
	const params = new URLSearchParams(window.location.search);
	if(params.get("q") === q()) {
		id = params.get("id");
	}
	let path = '/api/v0/epub?q=' + encodeURIComponent(q());
	if(id) {
		path = path + '&id=' + encodeURIComponent(id);
	}
	exportReq.open('GET', path);
	exportReq.send(data);
}

window.epub = epub;

window.onload = setup;
function setup() {
	if(navigator.userAgent.indexOf('ooglebot') >= 0) { return; }
	if(navigator.userAgent.indexOf('BingPreview') >= 0) { return; }
	if(navigator.userAgent.indexOf('bingbot/') >= 0) { return; }
	if(q()) { epub(); }
}

