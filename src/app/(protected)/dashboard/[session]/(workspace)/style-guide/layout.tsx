import React from "react"

type Props = {
    children: React.ReactNode
}

const DesignSystemLayout = ({ children }: Props) => {
    return <div className="min-h-screen w-full bg-[#06060B]">{children}</div>
}

export default DesignSystemLayout
