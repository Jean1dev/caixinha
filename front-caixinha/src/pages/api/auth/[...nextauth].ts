//@ts-nocheck
import NextAuth, { type NextAuthOptions } from 'next-auth'
import KeycloakProvider from 'next-auth/providers/keycloak'
import GoogleProvider from "next-auth/providers/google"

export const authOptions: NextAuthOptions = {
  providers: [
    KeycloakProvider({
      clientId: 'caixinha-client-id',
      clientSecret: `${process.env.AUTH_SECRET}`,
      issuer: 'https://lemur-5.cloud-iam.com/auth/realms/caixinha-auth-server',
    }),
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET
    })
  ]
}

export default NextAuth(authOptions)
