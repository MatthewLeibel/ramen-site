// The shelf's clock: a tab in the background slows its own timers down to once a minute, this keeps counting.
setInterval(() => postMessage(0), 250);
