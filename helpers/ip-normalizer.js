function normalizeIP(ip) {
    if (!ip || ip === '') {
        return '127.0.0.1';
    }
    
    if (ip === '::1') {
        return '127.0.0.1';
    }
    if (ip === '::ffff:127.0.0.1') {
        return '127.0.0.1';
    }
    if (ip === '::') {
        return '127.0.0.1';
    }
    
    if (ip === 'localhost') {
        return '127.0.0.1';
    }
    
    let normalizedIP = ip;
    if (ip.includes(':') && !ip.startsWith('::') && ip.split(':').length > 2) {
        normalizedIP = ip.split(':')[0];
    }
    
    return normalizedIP;
}

function getClientIP(req) {
    const possibleIPs = [
        req.headers['x-real-ip'],
        req.headers['x-forwarded-for']?.split(',')[0],
        req.headers['x-client-ip'],
        req.ip,
        req.connection?.remoteAddress,
        req.socket?.remoteAddress
    ];
    
    let ip = possibleIPs.find(ip => ip && ip !== '') || '127.0.0.1';
    
    return normalizeIP(ip);
}

module.exports = {
    normalizeIP,
    getClientIP
}; 