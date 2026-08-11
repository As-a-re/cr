'use client'

import React from 'react'
import { motion } from 'motion/react'
import {
  pageLoadVariants,
  pageLoadItemVariants,
  fadeInVariants,
  slideUpVariants,
} from '@/lib/animations'

interface AnimatedContainerProps {
  children: React.ReactNode
  variant?: 'pageLoad' | 'fadeIn' | 'slideUp'
  delay?: number
  className?: string
}

export function AnimatedContainer({
  children,
  variant = 'pageLoad',
  delay = 0,
  className = '',
}: AnimatedContainerProps) {
  const variantMap = {
    pageLoad: pageLoadVariants,
    fadeIn: fadeInVariants,
    slideUp: slideUpVariants,
  }

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={variantMap[variant]}
      transition={{ delay }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

interface AnimatedItemProps {
  children: React.ReactNode
  className?: string
}

export function AnimatedItem({ children, className = '' }: AnimatedItemProps) {
  return (
    <motion.div variants={pageLoadItemVariants} className={className}>
      {children}
    </motion.div>
  )
}

interface AnimatedGridProps {
  children: React.ReactNode
  className?: string
  columns?: number
}

export function AnimatedGrid({
  children,
  className = '',
  columns = 3,
}: AnimatedGridProps) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={pageLoadVariants}
      className={`grid grid-cols-1 ${
        columns === 2
          ? 'md:grid-cols-2'
          : columns === 3
            ? 'md:grid-cols-2 lg:grid-cols-3'
            : 'md:grid-cols-4'
      } gap-6 ${className}`}
    >
      {React.Children.map(children, (child) => (
        <AnimatedItem>{child}</AnimatedItem>
      ))}
    </motion.div>
  )
}
