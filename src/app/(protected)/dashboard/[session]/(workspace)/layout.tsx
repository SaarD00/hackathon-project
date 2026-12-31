import type { Metadata } from 'next'
import Navbar from '@/components/navbar'
import { SubscriptionEntitlementQuery } from '@/convex/query.config'
import React from 'react'

export const metadata: Metadata = {
    title: 'Canvas Workspace',
    robots: {
        index: false,
        follow: false,
        nocache: true,
        googleBot: {
            index: false,
            follow: false,
            noimageindex: true,
        },
    },
}

type Props = {
    children: React.ReactNode
}
const Layout = async ({ children }: Props) => {
    const { entitlement } = await SubscriptionEntitlementQuery()
    if (!entitlement._valueJSON) {
        // redirect(`/dashboard/${combinedSlug(profileName!)}`)
    }
    return (
        <div className='grid grid-cols-1'>
            <Navbar />
            {children}
        </div>
    )
}

export default Layout
