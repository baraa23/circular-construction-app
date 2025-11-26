import * as React from "react"
import { cn } from "../../lib/utils"

const Select = ({ value, onValueChange, children }) => {
  const [open, setOpen] = React.useState(false)

  const clonedChildren = React.Children.map(children, child => {
    if (!React.isValidElement(child)) return child
    if (child.type === SelectTrigger) {
      return React.cloneElement(child, { value, onValueChange, open, setOpen })
    }
    if (child.type === SelectContent) {
      return open ? React.cloneElement(child, { value, onValueChange, setOpen }) : null
    }
    return child
  })

  return (
    <>
      <div className="relative">{clonedChildren}</div>
      {open && <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />}
    </>
  )
}

const SelectTrigger = React.forwardRef(
  ({ className, children, open, setOpen, ...props }, ref) => {
    return (
      <button
        ref={ref}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(prev => !prev)}
        className={cn(
          "flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        {...props}
      >
        {children}
      </button>
    )
  }
)
SelectTrigger.displayName = "SelectTrigger"

const SelectValue = ({ placeholder, children }) => {
  return <span>{children || placeholder}</span>
}

const SelectContent = React.forwardRef(({ className, children, onValueChange, setOpen, value, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        "absolute left-0 right-0 z-50 mt-2 max-h-72 overflow-auto rounded-md border bg-popover text-popover-foreground shadow-lg",
        className
      )}
      onClick={(e) => e.stopPropagation()}
      {...props}
    >
      <div className="p-1">
        {React.Children.map(children, child => {
          if (child?.type === SelectItem) {
            return React.cloneElement(child, {
              onValueChange,
              setOpen,
              selected: value === child.props.value
            })
          }
          return child
        })}
      </div>
    </div>
  )
})
SelectContent.displayName = "SelectContent"

const SelectItem = React.forwardRef(({ className, children, value, onValueChange, setOpen, selected, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        "relative flex w-full cursor-pointer select-none items-center rounded-sm py-1.5 px-2 text-sm outline-none hover:bg-accent hover:text-accent-foreground",
        selected && "bg-accent",
        className
      )}
      onClick={() => {
        onValueChange?.(value)
        setOpen?.(false)
      }}
      {...props}
    >
      {children}
    </div>
  )
})
SelectItem.displayName = "SelectItem"

export { Select, SelectTrigger, SelectValue, SelectContent, SelectItem }
