import * as React from "react"

const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={`rounded-xl border border-[#E3DACD] bg-white text-[#292421] shadow-xs ${className || ""}`}
    {...props}
  />
))
Card.displayName = "Card"

export { Card }
