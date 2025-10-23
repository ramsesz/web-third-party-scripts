/**
 * @jest-environment jsdom
 */

describe('Google Tag Manager Service', () => {
    let mockVue;
    let mockPageService;
    let cookieHookCallback;
    let serviceConfig;

    beforeEach(() => {
        // Clear document
        document.head.innerHTML = '';
        document.body.innerHTML = '';

        // Mock page service
        mockPageService = {
            cookieProviders: {},
            addCookieHook: jest.fn((callback) => {
                cookieHookCallback = callback;
            }),
            getApplicationProperties: jest.fn(() => ({
                googleTagManagerId: 'GTM-TEST123'
            }))
        };

        // Mock Vue service
        mockVue = {
            service: jest.fn((name, config) => {
                // Store the service config for testing
                serviceConfig = config;
            })
        };

        global.Vue = mockVue;

        // Clear the module cache to ensure fresh require
        jest.resetModules();
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    test('should register googleTagManager service', () => {
        require('./gtm.js');

        expect(mockVue.service).toHaveBeenCalledWith(
            'googleTagManager',
            expect.objectContaining({
                services: ['page'],
                activate: expect.any(Function)
            })
        );
    });

    test('should define allowed cookie providers', (done) => {
        require('./gtm.js');

        serviceConfig.$services = {page: mockPageService};

        serviceConfig.activate(() => {
            expect(mockPageService.cookieProviders.googleTagManager).toEqual([
                '__googleTagManageruuid.*',
                'googleTagManagerConnectionTime.*',
                'AMCV_.*',
                '_hjSessionUser_.*',
                '_gcl_au',
                'utag_main'
            ]);
            done();
        });
    });

    test('should register cookie hook', (done) => {
        require('./gtm.js');

        serviceConfig.$services = {page: mockPageService};

        serviceConfig.activate(() => {
            expect(mockPageService.addCookieHook).toHaveBeenCalledWith(expect.any(Function));
            done();
        });
    });

    test('should inject GTM script when cookie is accepted', (done) => {
        require('./gtm.js');

        serviceConfig.$services = {page: mockPageService};

        serviceConfig.activate(() => {
            // Trigger cookie hook with googleTagManager cookie
            cookieHookCallback(['googleTagManager']);

            // Check if script was injected
            const scripts = document.head.getElementsByTagName('script');

            const gtmScript = scripts[0];
            const inlineScript = scripts[1];

            expect(gtmScript.src).toContain('https://www.googletagmanager.com/gtm.js');


            expect(inlineScript.innerHTML).toContain('GTM-TEST123');
            expect(inlineScript.innerHTML).toContain('googletagmanager.com/gtm.js');

            done();
        });
    });

    test('should inject GTM noscript iframe when cookie is accepted', (done) => {
        require('./gtm.js');

        serviceConfig.$services = {page: mockPageService};

        serviceConfig.activate(() => {
            // Trigger cookie hook with googleTagManager cookie
            cookieHookCallback(['googleTagManager']);

            // Check if noscript was injected
            const noscripts = document.body.getElementsByTagName('noscript');
            expect(noscripts.length).toBe(1);
            expect(noscripts[0].innerHTML).toContain('GTM-TEST123');
            expect(noscripts[0].innerHTML).toContain('googletagmanager.com/ns.html');
            expect(noscripts[0].innerHTML).toContain('height="0"');
            expect(noscripts[0].innerHTML).toContain('width="0"');

            done();
        });
    });

    test('should not inject GTM when cookie is not accepted', (done) => {
        require('./gtm.js');

        serviceConfig.$services = {page: mockPageService};

        serviceConfig.activate(() => {
            // Trigger cookie hook without googleTagManager cookie
            cookieHookCallback(['otherCookie']);

            // Check that nothing was injected
            const scripts = document.head.getElementsByTagName('script');
            const noscripts = document.body.getElementsByTagName('noscript');

            expect(scripts.length).toBe(0);
            expect(noscripts.length).toBe(0);

            done();
        });
    });

    test('should not inject GTM when googleTagManagerId is missing', (done) => {
        require('./gtm.js');

        mockPageService.getApplicationProperties = jest.fn(() => ({}));
        serviceConfig.$services = {page: mockPageService};

        serviceConfig.activate(() => {
            // Trigger cookie hook with googleTagManager cookie
            cookieHookCallback(['googleTagManager']);

            // Check that nothing was injected
            const scripts = document.head.getElementsByTagName('script');
            const noscripts = document.body.getElementsByTagName('noscript');

            expect(scripts.length).toBe(0);
            expect(noscripts.length).toBe(0);

            done();
        });
    });
});
