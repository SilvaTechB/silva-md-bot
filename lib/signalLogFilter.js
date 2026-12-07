// libsignal writes some routine encryption-session lifecycle messages and repeated
// Bad MAC decryption failures directly to the global console. Keep those out of
// normal production logs without muting unrelated application or connection errors.
// Set SILVA_VERBOSE_SIGNAL_LOGS=1 to restore the dependency's raw diagnostics.
module.exports = function installSignalLogFilter() {
    if (process.env.SILVA_VERBOSE_SIGNAL_LOGS === '1') return;

    const originalInfo = console.info.bind(console);
    const originalError = console.error.bind(console);

    console.info = (...args) => {
        const message = args[0];
        if (message === 'Closing session' || message === 'Opening session') return;
        originalInfo(...args);
    };

    console.error = (...args) => {
        const message = args[0];
        if (message === 'Failed to decrypt message with any known session...') return;
        if (typeof message === 'string' && message.startsWith('Session error:Error: Bad MAC')) return;
        originalError(...args);
    };
};
