(function () {
	var savedTheme = null;
	try {
		savedTheme = localStorage.getItem('theme');
	} catch (error) {}
	var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
	var isDark = savedTheme ? savedTheme === 'dark' : prefersDark;
	document.documentElement.classList.toggle('dark', isDark);
})();
