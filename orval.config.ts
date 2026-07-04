import { defineConfig } from 'orval';

export default defineConfig({
  oncast: {
    input: {
      target: './openapi/swagger.json'
    },
    output: {
      mode: 'tags-split',
      target: './src/shared/api/generated/endpoints',
      schemas: './src/shared/api/generated/model',
      client: 'react-query',
      httpClient: 'axios',
      clean: true,
      override: {
        mutator: {
          path: './src/shared/api/client/custom-instance.ts',
          name: 'customInstance'
        },
        query: {
          useQuery: true,
          useMutation: true,
          signal: true
        }
      }
    }
  }
});
