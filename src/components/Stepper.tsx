"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface StepperProps {
  steps: string[];
  currentStep: number;
  onStepClick?: (step: number) => void;
}

export function Stepper({ steps, currentStep, onStepClick }: StepperProps) {
  return (
    <div className="w-full">
      <div className="mb-3 flex items-center justify-between sm:mb-4">
        {steps.map((step, index) => (
          <div key={index} className="flex flex-col items-center flex-1">
            {/* Circle */}
            <button
              onClick={() => onStepClick?.(index)}
              disabled={index > currentStep}
              className={cn(
                "mb-1 flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition-all duration-200 ease-out sm:mb-2 sm:h-10 sm:w-10 sm:text-base",
                index < currentStep
                  ? "bg-primary text-primary-foreground"
                  : index === currentStep
                    ? "bg-primary text-primary-foreground ring-2 ring-primary/30"
                    : "bg-muted text-muted-foreground"
              )}
            >
              {index < currentStep ? <Check className="h-5 w-5 sm:h-6 sm:w-6" /> : index + 1}
            </button>
            {/* Label */}
            <span className="text-xs font-medium text-center text-muted-foreground max-w-[100px]">
              {step}
            </span>
          </div>
        ))}
      </div>

      {/* Progress bar */}
      <div className="mb-4 h-1 overflow-hidden rounded-full bg-muted sm:mb-6">
        <div
          className="h-full bg-primary transition-all duration-300"
          style={{
            width: `${((currentStep + 1) / steps.length) * 100}%`,
          }}
        />
      </div>
    </div>
  );
}
