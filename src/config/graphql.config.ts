import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'path';

export const graphQlModuleOpts: ApolloDriverConfig = {
  driver: ApolloDriver,
  autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
  sortSchema: true,
  playground: true,
  introspection: true,
  csrfPrevention: false,
  subscriptions: {
    'graphql-ws': true,
    'subscriptions-transport-ws': true,
  },
};
