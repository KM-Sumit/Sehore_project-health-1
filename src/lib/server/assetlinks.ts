/**
 * Digital Asset Links for the Android Trusted Web Activity.
 *
 * Served at `/.well-known/assetlinks.json` by hooks.server.ts. The same file
 * is kept in `static/.well-known/assetlinks.json` for static hosts and in
 * `play-store/assetlinks.json` as a deployment reference.
 */
export const assetlinks = [
	{
		relation: ['delegate_permission/common.handle_all_urls'],
		target: {
			namespace: 'android_app',
			package_name: 'in.bloodlinepathology.app',
			sha256_cert_fingerprints: [
				'B5:B4:48:75:73:E8:0B:E5:CC:99:83:05:AD:C7:42:1E:2A:20:BE:62:4D:7F:36:D5:CA:F2:E7:BC:B8:FA:93:DC'
			]
		}
	}
];
