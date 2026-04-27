import { Check } from 'lucide-react';

/**
 * StepIndicator - Visual progress indicator for multi-step forms
 *
 * Props:
 *   steps       : string[]  - step labels e.g. ['Personal', 'Phone', 'Documents', 'Review']
 *   currentStep : number    - 1-based current step index
 */
export default function StepIndicator({ steps, currentStep }) {
  return (
    <div className="w-full">
      {/* Step dots + connecting lines */}
      <div className="flex items-center justify-between relative">
        {steps.map((_, index) => {
          const stepNumber = index + 1;
          const isCompleted = stepNumber < currentStep;
          const isActive = stepNumber === currentStep;

          return (
            <div key={index} className="flex items-center flex-1 last:flex-none">
              {/* Circle */}
              <div
                className={`
                  relative z-10 flex items-center justify-center w-8 h-8 rounded-full
                  font-bold text-sm transition-all duration-300 shrink-0
                  ${isCompleted ? 'bg-green-500 text-white shadow-md shadow-green-200' : ''}
                  ${isActive ? 'bg-blue-600 text-white shadow-md shadow-blue-200 scale-110' : ''}
                  ${!isCompleted && !isActive ? 'bg-gray-200 text-gray-400' : ''}
                `}
              >
                {isCompleted ? <Check size={14} strokeWidth={3} /> : stepNumber}
              </div>

              {/* Connector line */}
              {index < steps.length - 1 && (
                <div className="flex-1 h-0.5 mx-1 rounded-full overflow-hidden bg-gray-200">
                  <div
                    className="h-full bg-green-500 transition-all duration-500"
                    style={{ width: isCompleted ? '100%' : '0%' }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Step labels */}
      <div className="flex justify-between mt-2">
        {steps.map((label, index) => {
          const stepNumber = index + 1;
          const isActive = stepNumber === currentStep;
          const isCompleted = stepNumber < currentStep;
          return (
            <span
              key={index}
              className={`
                text-xs font-medium transition-colors duration-200 text-center
                ${isActive ? 'text-blue-600' : isCompleted ? 'text-green-600' : 'text-gray-400'}
              `}
              style={{ width: `${100 / steps.length}%` }}
            >
              {label}
            </span>
          );
        })}
      </div>
    </div>
  );
}