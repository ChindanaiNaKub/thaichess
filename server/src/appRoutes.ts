/**
 * Known application paths served by the SPA. Derived from the shared route
 * patterns in shared/appRoutePaths.ts so client routes and server 404 checks
 * cannot drift apart.
 */
import { isKnownAppPath } from '../../shared/appRoutePaths';

export { isKnownAppPath };
