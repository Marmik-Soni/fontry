import { type RouteConfig, index, route } from '@react-router/dev/routes';

export default [
  index('routes/landing.tsx'),
  route('canvas', 'routes/canvas.tsx'),
  route('*', 'routes/not-found.tsx'),
] satisfies RouteConfig;
