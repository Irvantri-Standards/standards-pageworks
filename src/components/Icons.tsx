import React from 'react';
import { ThemeMode } from '../types/pageworks';

export function IrvantriLogo({
  className = 'w-7 h-7',
  variant = 'default',
}: {
  className?: string;
  variant?: 'default' | 'inverse' | 'color';
}) {
  const showColor = variant !== 'inverse';
  const showInverse = variant !== 'color';
  const colorSpanClass =
    variant === 'color'
      ? 'inline-flex items-center justify-center w-full h-full shrink-0'
      : 'inline-flex dark:hidden items-center justify-center w-8 h-8 shrink-0';
  const inverseSpanClass =
    variant === 'inverse'
      ? 'inline-flex items-center justify-center w-full h-full shrink-0'
      : 'hidden dark:inline-flex items-center justify-center w-8 h-8 shrink-0';

  return (
    <>
      {showColor && (
      <span className={colorSpanClass}>
        <svg
          role="img"
          aria-label="Irvantri Standards"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 270 270"
          className={className}
          fillRule="evenodd"
          clipRule="evenodd"
          strokeLinejoin="round"
          strokeMiterlimit="2"
        >
          <g transform="matrix(1,0,0,1,-163.041581,-136.707411)">
            <g transform="matrix(1,0,0,1,-1456.376436,-715.225019)">
              <g transform="matrix(4.050631,0,0,4.050631,3835.206596,875.673181)">
                <path
                  d="M-511.236,38.858L-511.236,26.276L-508.173,29.342L-508.173,46.094L-511.236,46.094L-540.047,17.283C-541.249,20.413 -541.908,23.813 -541.908,27.368C-541.908,42.894 -529.321,55.482 -513.795,55.482C-505.101,55.482 -497.332,51.537 -492.175,45.338L-488.545,48.967C-494.64,56.085 -503.691,60.596 -513.795,60.596C-532.146,60.596 -547.023,45.72 -547.023,27.368C-547.023,22.529 -545.989,17.932 -544.128,13.787L-544.128,13.784C-543.34,12.024 -542.4,10.347 -541.329,8.766L-537.635,12.462L-511.236,38.858Z"
                  fill="#DE0029"
                />
              </g>
            </g>
            <g transform="matrix(1,0,0,1,-1456.376436,-715.225019)">
              <g transform="matrix(4.050631,0,0,4.050631,3835.206596,875.673181)">
                <path
                  d="M-513.795,-5.861C-495.443,-5.861 -480.566,9.017 -480.566,27.368C-480.566,34.261 -482.666,40.663 -486.26,45.972L-489.956,42.275L-516.353,15.878L-516.353,28.46L-519.417,25.396L-519.417,8.644L-516.353,8.644L-487.545,37.452C-486.341,34.322 -485.681,30.922 -485.681,27.368C-485.681,11.842 -498.268,-0.745 -513.795,-0.745C-522.488,-0.745 -530.258,3.201 -535.415,9.398L-539.044,5.768C-532.95,-1.349 -523.9,-5.861 -513.795,-5.861Z"
                  fill="#074C96"
                />
              </g>
            </g>
          </g>
        </svg>
      </span>
      )}
      {showInverse && (
      <span className={inverseSpanClass}>
        <svg
          role="img"
          aria-label="Irvantri Standards"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 270 270"
          className={className}
          fillRule="evenodd"
          clipRule="evenodd"
          strokeLinejoin="round"
          strokeMiterlimit="2"
        >
          <g transform="matrix(1,0,0,1,-163.041581,-136.707411)">
            <g transform="matrix(1,0,0,1,-1456.376436,-715.225019)">
              <g transform="matrix(4.050631,0,0,4.050631,3835.206596,875.673181)">
                <path
                  d="M-511.236,38.858L-511.236,26.276L-508.173,29.342L-508.173,46.094L-511.236,46.094L-540.047,17.283C-541.249,20.413 -541.908,23.813 -541.908,27.368C-541.908,42.894 -529.321,55.482 -513.795,55.482C-505.101,55.482 -497.332,51.537 -492.175,45.338L-488.545,48.967C-494.64,56.085 -503.691,60.596 -513.795,60.596C-532.146,60.596 -547.023,45.72 -547.023,27.368C-547.023,22.529 -545.989,17.932 -544.128,13.787L-544.128,13.784C-543.34,12.024 -542.4,10.347 -541.329,8.766L-537.635,12.462L-511.236,38.858Z"
                  fill="#FFFFFF"
                />
              </g>
            </g>
            <g transform="matrix(1,0,0,1,-1456.376436,-715.225019)">
              <g transform="matrix(4.050631,0,0,4.050631,3835.206596,875.673181)">
                <path
                  d="M-513.795,-5.861C-495.443,-5.861 -480.566,9.017 -480.566,27.368C-480.566,34.261 -482.666,40.663 -486.26,45.972L-489.956,42.275L-516.353,15.878L-516.353,28.46L-519.417,25.396L-519.417,8.644L-516.353,8.644L-487.545,37.452C-486.341,34.322 -485.681,30.922 -485.681,27.368C-485.681,11.842 -498.268,-0.745 -513.795,-0.745C-522.488,-0.745 -530.258,3.201 -535.415,9.398L-539.044,5.768C-532.95,-1.349 -523.9,-5.861 -513.795,-5.861Z"
                  fill="#FFFFFF"
                />
              </g>
            </g>
          </g>
        </svg>
      </span>
      )}
    </>
  );
}

export function ThemeIcon({ mode }: { mode: ThemeMode }) {
  if (mode === 'irvantri') {
    return (
      <svg className="w-4 h-4 shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.098 19.902a3.75 3.75 0 0 0 5.304 0l6.401-6.402M6.75 21A3.75 3.75 0 0 1 3 17.25V4.125C3 3.504 3.504 3 4.125 3h5.25c.621 0 1.125.504 1.125 1.125v4.072M6.75 21a3.75 3.75 0 0 0 3.75-3.75V8.197M6.75 21h13.125c.621 0 1.125-.504 1.125-1.125v-5.25c0-.621-.504-1.125-1.125-1.125h-4.072M10.5 8.197l2.88-2.88c.438-.439 1.15-.439 1.59 0l3.712 3.713c.44.44.44 1.152 0 1.59l-2.879 2.88M6.75 17.25h.008v.008H6.75v-.008Z" />
      </svg>
    );
  }
  if (mode === 'dark') {
    return (
      <svg className="w-4 h-4 shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z" />
      </svg>
    );
  }
  if (mode === 'system') {
    return (
      <svg className="w-4 h-4 shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25m18 0A2.25 2.25 0 0 0 18.75 3H5.25A2.25 2.25 0 0 0 3 5.25m18 0V12a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 12V5.25" />
      </svg>
    );
  }
  return (
    <svg className="w-4 h-4 shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z" />
    </svg>
  );
}

export function CheckIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
    </svg>
  );
}

export function ChevronDownIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
    </svg>
  );
}

export function ChevronLeftIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
    </svg>
  );
}

export function ChevronRightIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
    </svg>
  );
}

export function SearchIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
    </svg>
  );
}

export function CloseIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
    </svg>
  );
}

export function PlusIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  );
}

export function MinusIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" />
    </svg>
  );
}

export function TrashIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
    </svg>
  );
}

export function DuplicateIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75" />
    </svg>
  );
}

export function DocumentIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
    </svg>
  );
}

export function PresentationIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 0 0 6 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0 1 18 16.5h-2.25m-7.5 0h7.5m-7.5 0-1 3m8.5-3 1 3m0 0 .5 1.5m-.5-1.5h-9.5m0 0-.5 1.5M9 11.25v1.5M12 9v3.75m3-6v6" />
    </svg>
  );
}

export function UploadIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
    </svg>
  );
}

export function WarningIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
    </svg>
  );
}

export function CheckCircleIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
    </svg>
  );
}

export function ArrowRightIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
    </svg>
  );
}

export function ArrowLeftIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
    </svg>
  );
}

export function GripDotsIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 9h16.5m-16.5 6.75h16.5" />
    </svg>
  );
}

export function EllipsisVerticalIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.75a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5ZM12 12.75a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5ZM12 18.75a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5Z" />
    </svg>
  );
}

export function EyeIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
    </svg>
  );
}

export function EyeSlashIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" />
    </svg>
  );
}

export function AdjustmentsHorizontalIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75" />
    </svg>
  );
}

export function ListBulletIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM3.75 12h.007v.008H3.75V12Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm-.375 5.25h.007v.008H3.75v-.008Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
    </svg>
  );
}

export function Squares2X2Icon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z" />
    </svg>
  );
}

export function ArrowUpIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5 12 3m0 0 7.5 7.5M12 3v18" />
    </svg>
  );
}

export function ArrowDownIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 13.5 12 21m0 0-7.5-7.5M12 21V3" />
    </svg>
  );
}

export function TableCellsIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 0 1-1.125-1.125M3.375 19.5h7.5c.621 0 1.125-.504 1.125-1.125m-9.75 0V5.625m0 12.75v-1.5c0-.621.504-1.125 1.125-1.125m18.375 2.625V5.625m0 12.75c0 .621-.504 1.125-1.125 1.125m1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125m0 3.75h-7.5A1.125 1.125 0 0 1 12 18.375m9.75-12.75c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125m19.5 0v1.5c0 .621-.504 1.125-1.125 1.125M2.25 5.625v1.5c0 .621.504 1.125 1.125 1.125m0 0h17.25m-17.25 0h7.5c.621 0 1.125.504 1.125 1.125" />
    </svg>
  );
}

export function InformationCircleIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="m11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z" />
    </svg>
  );
}

export function NumberedListIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.242 5.992h12m-12 6.003H20.24m-12 5.999h12M4.117 7.495v-3.75H2.99m1.125 3.75H2.99m1.125 0H5.24m-1.92 2.577a1.125 1.125 0 1 1 1.591 1.59l-1.83 1.83h2.16M2.99 15.745h1.125a1.125 1.125 0 0 1 0 2.25H3.74m0-.002h.375a1.125 1.125 0 0 1 0 2.25H2.99" />
    </svg>
  );
}

export function PencilIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125" />
    </svg>
  );
}

export function LinkIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244" />
    </svg>
  );
}

export function BoltIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="m3.75 13.5 10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75Z" />
    </svg>
  );
}

export function LockClosedIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
    </svg>
  );
}

export function PhotoIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
    </svg>
  );
}

export function ArrowDownTrayIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
    </svg>
  );
}

export function ArrowPathIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  );
}

export function FolderIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z" />
    </svg>
  );
}

export function ViewColumnsIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 4.5v15m6-15v15m-10.875 0h15.75c.621 0 1.125-.504 1.125-1.125V5.625c0-.621-.504-1.125-1.125-1.125H4.125C3.504 4.5 3 5.004 3 5.625v12.75c0 .621.504 1.125 1.125 1.125Z" />
    </svg>
  );
}

export function ShieldCheckIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" />
    </svg>
  );
}

/**
 * Parent-Endorsed Lockup (`AST-B01-03`, B01 §5.2.1): Primary Symbol, wordmark and the
 * verbatim Endorsement Line "A member of Irvantri Group" (E01 §5.2.2). Vector paths are
 * copied unmodified from `irvantri-standards` `02_Assets/AST-B01-03_Parent-Lockup.svg`.
 * Minimum print width is 64 mm; formal documents use 80 mm (cover) and 72 mm (header, back page).
 */
export function ParentLockup({ className = '' }: { className?: string }) {
  return (
    <svg
      role="img"
      aria-label="Irvantri Standards — A member of Irvantri Group"
      xmlns="http://www.w3.org/2000/svg"
      width="664"
      height="160"
      viewBox="0 0 664 160"
      className={className}
    >
      <g
        transform="matrix(2.407572,0,0,2.407572,1316.99836,14.109575)"
        fillRule="evenodd"
        clipRule="evenodd"
        strokeLinejoin="round"
        strokeMiterlimit="2"
      >
        <path d="M-511.236,38.858L-511.236,26.276L-508.173,29.342L-508.173,46.094L-511.236,46.094L-540.047,17.283C-541.249,20.413 -541.908,23.813 -541.908,27.368C-541.908,42.894 -529.321,55.482 -513.795,55.482C-505.101,55.482 -497.332,51.537 -492.175,45.338L-488.545,48.967C-494.64,56.085 -503.691,60.596 -513.795,60.596C-532.146,60.596 -547.023,45.72 -547.023,27.368C-547.023,22.529 -545.989,17.932 -544.128,13.787L-544.128,13.784C-543.34,12.024 -542.4,10.347 -541.329,8.766L-537.635,12.462L-511.236,38.858Z" fill="#DE0029" />
        <path d="M-513.795,-5.861C-495.443,-5.861 -480.566,9.017 -480.566,27.368C-480.566,34.261 -482.666,40.663 -486.26,45.972L-489.956,42.275L-516.353,15.878L-516.353,28.46L-519.417,25.396L-519.417,8.644L-516.353,8.644L-487.545,37.452C-486.341,34.322 -485.681,30.922 -485.681,27.368C-485.681,11.842 -498.268,-0.745 -513.795,-0.745C-522.488,-0.745 -530.258,3.201 -535.415,9.398L-539.044,5.768C-532.95,-1.349 -523.9,-5.861 -513.795,-5.861Z" fill="#074C96" />
      </g>
      <rect x="192" y="4" width="4" height="152" fill="#CBD5E1" />
      <g fillRule="nonzero">
        <path d="M247.812 44H229.664V38.956L234.032 37.032V13.84L229.664 11.916V6.872H247.812V11.916L243.496 13.84V37.032L247.812 38.956ZM264.172 6.872Q278.368 6.872 278.368 17.948Q278.368 21.536 276.782 23.98Q275.196 26.424 272.44 27.828L282.58 44H271.972L264.588 30.064H262.144V44H252.732V6.872ZM264.016 13.84H262.144V23.148H263.912Q266.096 23.148 267.474 21.978Q268.852 20.808 268.852 18.26Q268.852 16.024 267.708 14.932Q266.564 13.84 264.016 13.84ZM315.372 6.872 303.88 44H292.856L281.468 6.872H292.024L296.808 27.464Q297.016 28.296 297.38 29.882Q297.744 31.468 298.056 33.132Q298.368 34.796 298.42 35.888Q298.524 34.796 298.81 33.158Q299.096 31.52 299.408 29.934Q299.72 28.348 299.876 27.516L304.868 6.872ZM338.024 44 336.308 36.044H324.972L323.204 44H312.856L324.244 6.716H336.776L348.32 44ZM332.408 21.172Q331.992 19.456 331.472 17.272Q330.952 15.088 330.588 12.904Q330.276 15.088 329.782 17.272Q329.288 19.456 328.872 21.172L326.896 28.66H334.384ZM384.804 44H372.48L359.688 16.804H359.48Q359.48 17.74 359.584 19.43Q359.688 21.12 359.792 23.07Q359.896 25.02 359.948 26.84V44H351.576V6.872H363.848L376.588 33.756H376.744Q376.744 32.82 376.666 31.208Q376.588 29.596 376.484 27.698Q376.38 25.8 376.38 24.084V6.872H384.804ZM407.196 44H397.784V14.204H389.256V6.872H415.724V14.204H407.196ZM431.668 6.872Q445.864 6.872 445.864 17.948Q445.864 21.536 444.278 23.98Q442.692 26.424 439.936 27.828L450.076 44H439.468L432.084 30.064H429.64V44H420.228V6.872ZM431.512 13.84H429.64V23.148H431.408Q433.592 23.148 434.97 21.978Q436.348 20.808 436.348 18.26Q436.348 16.024 435.204 14.932Q434.06 13.84 431.512 13.84ZM468.776 44H450.628V38.956L454.996 37.032V13.84L450.628 11.916V6.872H468.776V11.916L464.46 13.84V37.032L468.776 38.956Z" fill="#092B55" />
        <path d="M254.52 87.236Q254.52 90.408 253.09 92.982Q251.66 95.556 248.644 97.038Q245.628 98.52 240.844 98.52Q237.308 98.52 234.968 97.948Q232.628 97.376 230.132 96.232V88.172Q232.94 89.472 235.826 90.356Q238.712 91.24 241.104 91.24Q243.184 91.24 244.146 90.278Q245.108 89.316 245.108 87.86Q245.108 86.092 243.678 84.974Q242.248 83.856 238.816 82.4Q236.268 81.308 234.37 79.93Q232.472 78.552 231.432 76.446Q230.392 74.34 230.392 71.064Q230.392 67.58 232.03 65.214Q233.668 62.848 236.632 61.6Q239.596 60.352 243.496 60.352Q246.928 60.352 249.658 61.106Q252.388 61.86 254.572 62.952L251.66 69.868Q249.424 68.776 247.24 68.178Q245.056 67.58 243.236 67.58Q241.416 67.58 240.558 68.464Q239.7 69.348 239.7 70.7Q239.7 71.792 240.35 72.598Q241 73.404 242.508 74.236Q244.016 75.068 246.564 76.368Q249.112 77.564 250.88 78.994Q252.648 80.424 253.584 82.374Q254.52 84.324 254.52 87.236ZM274.728 98H265.316V68.204H256.788V60.872H283.256V68.204H274.728ZM305.7 98 303.984 90.044H292.648L290.88 98H280.532L291.92 60.716H304.452L315.996 98ZM300.084 75.172Q299.668 73.456 299.148 71.272Q298.628 69.088 298.264 66.904Q297.952 69.088 297.458 71.272Q296.964 73.456 296.548 75.172L294.572 82.66H302.06ZM352.48 98H340.156L327.364 70.804H327.156Q327.156 71.74 327.26 73.43Q327.364 75.12 327.468 77.07Q327.572 79.02 327.624 80.84V98H319.252V60.872H331.524L344.264 87.756H344.42Q344.42 86.82 344.342 85.208Q344.264 83.596 344.16 81.698Q344.056 79.8 344.056 78.084V60.872H352.48ZM389.12 78.864Q389.12 85.26 386.858 89.498Q384.596 93.736 380.488 95.868Q376.38 98 370.764 98H359.532V60.872H371.596Q380.02 60.872 384.57 65.474Q389.12 70.076 389.12 78.864ZM379.396 79.176Q379.396 73.508 377.472 70.804Q375.548 68.1 371.7 68.1H368.944V90.72H371.024Q375.34 90.72 377.368 87.834Q379.396 84.948 379.396 79.176ZM415.256 98 413.54 90.044H402.204L400.436 98H390.088L401.476 60.716H414.008L425.552 98ZM409.64 75.172Q409.224 73.456 408.704 71.272Q408.184 69.088 407.82 66.904Q407.508 69.088 407.014 71.272Q406.52 73.456 406.104 75.172L404.128 82.66H411.616ZM440.248 60.872Q454.444 60.872 454.444 71.948Q454.444 75.536 452.858 77.98Q451.272 80.424 448.516 81.828L458.656 98H448.048L440.664 84.064H438.22V98H428.808V60.872ZM440.092 67.84H438.22V77.148H439.988Q442.172 77.148 443.55 75.978Q444.928 74.808 444.928 72.26Q444.928 70.024 443.784 68.932Q442.64 67.84 440.092 67.84ZM490.928 78.864Q490.928 85.26 488.666 89.498Q486.404 93.736 482.296 95.868Q478.188 98 472.572 98H461.34V60.872H473.404Q481.828 60.872 486.378 65.474Q490.928 70.076 490.928 78.864ZM481.204 79.176Q481.204 73.508 479.28 70.804Q477.356 68.1 473.508 68.1H470.752V90.72H472.832Q477.148 90.72 479.176 87.834Q481.204 84.948 481.204 79.176ZM519.404 87.236Q519.404 90.408 517.974 92.982Q516.544 95.556 513.528 97.038Q510.512 98.52 505.728 98.52Q502.192 98.52 499.852 97.948Q497.512 97.376 495.016 96.232V88.172Q497.824 89.472 500.71 90.356Q503.596 91.24 505.988 91.24Q508.068 91.24 509.03 90.278Q509.992 89.316 509.992 87.86Q509.992 86.092 508.562 84.974Q507.132 83.856 503.7 82.4Q501.152 81.308 499.254 79.93Q497.356 78.552 496.316 76.446Q495.276 74.34 495.276 71.064Q495.276 67.58 496.914 65.214Q498.552 62.848 501.516 61.6Q504.48 60.352 508.38 60.352Q511.812 60.352 514.542 61.106Q517.272 61.86 519.456 62.952L516.544 69.868Q514.308 68.776 512.124 68.178Q509.94 67.58 508.12 67.58Q506.3 67.58 505.442 68.464Q504.584 69.348 504.584 70.7Q504.584 71.792 505.234 72.598Q505.884 73.404 507.392 74.236Q508.9 75.068 511.448 76.368Q513.996 77.564 515.764 78.994Q517.532 80.424 518.468 82.374Q519.404 84.324 519.404 87.236Z" fill="#092B55" />
        <path d="M245.985 146 243.147 138.707H233.808L231.003 146H228L237.207 122.339H239.88L249.054 146ZM239.616 128.939Q239.517 128.675 239.286 127.982Q239.055 127.289 238.841 126.547Q238.626 125.804 238.494 125.408Q238.263 126.431 237.966 127.404Q237.669 128.378 237.471 128.939L234.798 136.067H242.256ZM279.876 127.982Q282.879 127.982 284.364 129.517Q285.849 131.051 285.849 134.483V146H282.978V134.615Q282.978 130.424 279.381 130.424Q276.807 130.424 275.702 131.909Q274.596 133.394 274.596 136.232V146H271.725V134.615Q271.725 130.424 268.095 130.424Q265.422 130.424 264.399 132.074Q263.376 133.724 263.376 136.826V146H260.472V128.312H262.815L263.244 130.721H263.409Q264.234 129.335 265.636 128.659Q267.039 127.982 268.623 127.982Q272.781 127.982 274.035 130.952H274.2Q275.091 129.434 276.625 128.708Q278.16 127.982 279.876 127.982ZM298.158 127.982Q300.435 127.982 302.068 128.972Q303.702 129.962 304.577 131.76Q305.451 133.559 305.451 135.968V137.717H293.34Q293.406 140.72 294.875 142.287Q296.343 143.855 298.983 143.855Q300.666 143.855 301.969 143.541Q303.273 143.228 304.659 142.634V145.175Q303.306 145.769 301.986 146.05Q300.666 146.33 298.851 146.33Q296.343 146.33 294.413 145.307Q292.482 144.284 291.409 142.255Q290.337 140.225 290.337 137.288Q290.337 134.384 291.31 132.305Q292.284 130.226 294.049 129.104Q295.815 127.982 298.158 127.982ZM298.125 130.358Q296.046 130.358 294.841 131.695Q293.637 133.031 293.406 135.407H302.415Q302.382 133.163 301.359 131.761Q300.336 130.358 298.125 130.358ZM329.343 127.982Q332.346 127.982 333.831 129.517Q335.316 131.051 335.316 134.483V146H332.445V134.615Q332.445 130.424 328.848 130.424Q326.274 130.424 325.168 131.909Q324.063 133.394 324.063 136.232V146H321.192V134.615Q321.192 130.424 317.562 130.424Q314.889 130.424 313.866 132.074Q312.843 133.724 312.843 136.826V146H309.939V128.312H312.282L312.711 130.721H312.876Q313.701 129.335 315.104 128.659Q316.506 127.982 318.09 127.982Q322.248 127.982 323.502 130.952H323.667Q324.558 129.434 326.092 128.708Q327.627 127.982 329.343 127.982ZM343.698 127.025Q343.698 128.147 343.649 129.12Q343.599 130.094 343.533 130.655H343.698Q344.457 129.533 345.777 128.774Q347.097 128.015 349.176 128.015Q352.476 128.015 354.473 130.308Q356.469 132.602 356.469 137.156Q356.469 141.71 354.456 144.02Q352.443 146.33 349.176 146.33Q347.097 146.33 345.777 145.571Q344.457 144.812 343.698 143.756H343.467L342.873 146H340.794V120.92H343.698ZM348.681 130.424Q345.876 130.424 344.787 132.041Q343.698 133.658 343.698 137.057V137.189Q343.698 140.456 344.771 142.188Q345.843 143.921 348.747 143.921Q351.123 143.921 352.295 142.172Q353.466 140.423 353.466 137.123Q353.466 130.424 348.681 130.424ZM367.92 127.982Q370.197 127.982 371.831 128.972Q373.464 129.962 374.339 131.76Q375.213 133.559 375.213 135.968V137.717H363.102Q363.168 140.72 364.637 142.287Q366.105 143.855 368.745 143.855Q370.428 143.855 371.732 143.541Q373.035 143.228 374.421 142.634V145.175Q373.068 145.769 371.748 146.05Q370.428 146.33 368.613 146.33Q366.105 146.33 364.175 145.307Q362.244 144.284 361.172 142.255Q360.099 140.225 360.099 137.288Q360.099 134.384 361.073 132.305Q362.046 130.226 363.812 129.104Q365.577 127.982 367.92 127.982ZM367.887 130.358Q365.808 130.358 364.604 131.695Q363.399 133.031 363.168 135.407H372.177Q372.144 133.163 371.121 131.761Q370.098 130.358 367.887 130.358ZM387.951 127.982Q388.446 127.982 389.024 128.031Q389.601 128.081 390.03 128.18L389.667 130.853Q389.238 130.754 388.727 130.688Q388.215 130.622 387.753 130.622Q386.4 130.622 385.212 131.365Q384.024 132.107 383.315 133.444Q382.605 134.78 382.605 136.562V146H379.701V128.312H382.077L382.407 131.546H382.539Q383.397 130.094 384.75 129.038Q386.103 127.982 387.951 127.982ZM417.288 137.123Q417.288 141.512 415.061 143.921Q412.833 146.33 409.038 146.33Q406.695 146.33 404.864 145.257Q403.032 144.185 401.976 142.123Q400.92 140.06 400.92 137.123Q400.92 132.734 403.131 130.358Q405.342 127.982 409.137 127.982Q411.546 127.982 413.378 129.055Q415.209 130.127 416.249 132.156Q417.288 134.186 417.288 137.123ZM403.923 137.123Q403.923 140.258 405.161 142.089Q406.398 143.921 409.104 143.921Q411.777 143.921 413.031 142.089Q414.285 140.258 414.285 137.123Q414.285 133.988 413.031 132.206Q411.777 130.424 409.071 130.424Q406.365 130.424 405.144 132.206Q403.923 133.988 403.923 137.123ZM430.026 130.556H425.571V146H422.667V130.556H419.565V129.203L422.667 128.213V127.19Q422.667 123.758 424.185 122.256Q425.703 120.755 428.409 120.755Q429.465 120.755 430.34 120.936Q431.214 121.118 431.841 121.349L431.082 123.626Q430.554 123.461 429.861 123.296Q429.168 123.131 428.442 123.131Q426.99 123.131 426.281 124.105Q425.571 125.078 425.571 127.157V128.312H430.026ZM448.836 146H440.322V144.284L443.094 143.657V124.814L440.322 124.154V122.438H448.836V124.154L446.064 124.814V143.657L448.836 144.284ZM461.244 127.982Q461.739 127.982 462.317 128.031Q462.894 128.081 463.323 128.18L462.96 130.853Q462.531 130.754 462.019 130.688Q461.508 130.622 461.046 130.622Q459.693 130.622 458.505 131.365Q457.317 132.107 456.608 133.444Q455.898 134.78 455.898 136.562V146H452.994V128.312H455.37L455.7 131.546H455.832Q456.69 130.094 458.043 129.038Q459.396 127.982 461.244 127.982ZM470.517 146 463.818 128.312H466.92L470.682 138.74Q470.946 139.466 471.243 140.357Q471.54 141.248 471.771 142.056Q472.002 142.865 472.101 143.426H472.233Q472.365 142.865 472.613 142.04Q472.86 141.215 473.173 140.324Q473.487 139.433 473.718 138.74L477.48 128.312H480.582L473.85 146ZM490.086 128.015Q493.32 128.015 494.871 129.434Q496.422 130.853 496.422 133.955V146H494.31L493.749 143.492H493.617Q492.462 144.944 491.192 145.637Q489.921 146.33 487.677 146.33Q485.268 146.33 483.684 145.06Q482.1 143.789 482.1 141.083Q482.1 138.443 484.179 137.007Q486.258 135.572 490.581 135.44L493.584 135.341V134.285Q493.584 132.074 492.627 131.216Q491.67 130.358 489.921 130.358Q488.535 130.358 487.281 130.77Q486.027 131.183 484.938 131.711L484.047 129.533Q485.202 128.906 486.786 128.46Q488.37 128.015 490.086 128.015ZM490.944 137.453Q487.644 137.585 486.374 138.509Q485.103 139.433 485.103 141.116Q485.103 142.601 486.011 143.294Q486.918 143.987 488.337 143.987Q490.581 143.987 492.066 142.75Q493.551 141.512 493.551 138.938V137.354ZM510.414 127.982Q513.582 127.982 515.199 129.517Q516.816 131.051 516.816 134.483V146H513.945V134.681Q513.945 130.424 509.985 130.424Q507.048 130.424 505.926 132.074Q504.804 133.724 504.804 136.826V146H501.9V128.312H504.243L504.672 130.721H504.837Q505.695 129.335 507.213 128.659Q508.731 127.982 510.414 127.982ZM528.201 143.954Q528.861 143.954 529.554 143.839Q530.247 143.723 530.676 143.591V145.802Q530.214 146.033 529.356 146.181Q528.498 146.33 527.706 146.33Q526.32 146.33 525.149 145.851Q523.977 145.373 523.251 144.185Q522.525 142.997 522.525 140.852V130.556H520.017V129.17L522.558 128.015L523.713 124.253H525.429V128.312H530.544V130.556H525.429V140.786Q525.429 142.403 526.205 143.178Q526.98 143.954 528.201 143.954ZM542.457 127.982Q542.952 127.982 543.53 128.031Q544.107 128.081 544.536 128.18L544.173 130.853Q543.744 130.754 543.233 130.688Q542.721 130.622 542.259 130.622Q540.906 130.622 539.718 131.365Q538.53 132.107 537.821 133.444Q537.111 134.78 537.111 136.562V146H534.207V128.312H536.583L536.913 131.546H537.045Q537.903 130.094 539.256 129.038Q540.609 127.982 542.457 127.982ZM549.321 121.679Q549.981 121.679 550.493 122.124Q551.004 122.57 551.004 123.527Q551.004 124.451 550.493 124.913Q549.981 125.375 549.321 125.375Q548.595 125.375 548.1 124.913Q547.605 124.451 547.605 123.527Q547.605 122.57 548.1 122.124Q548.595 121.679 549.321 121.679ZM550.74 128.312V146H547.836V128.312ZM575.556 133.559H583.707V145.109Q581.793 145.736 579.846 146.033Q577.899 146.33 575.424 146.33Q571.761 146.33 569.253 144.862Q566.745 143.393 565.442 140.671Q564.138 137.948 564.138 134.219Q564.138 130.523 565.59 127.817Q567.042 125.111 569.765 123.609Q572.487 122.108 576.348 122.108Q578.328 122.108 580.094 122.471Q581.859 122.834 583.377 123.494L582.255 126.068Q581.001 125.507 579.434 125.111Q577.866 124.715 576.183 124.715Q571.959 124.715 569.6 127.256Q567.24 129.797 567.24 134.219Q567.24 137.024 568.148 139.185Q569.055 141.347 571.002 142.552Q572.949 143.756 576.117 143.756Q577.668 143.756 578.757 143.591Q579.846 143.426 580.737 143.195V136.199H575.556ZM597.204 127.982Q597.699 127.982 598.277 128.031Q598.854 128.081 599.283 128.18L598.92 130.853Q598.491 130.754 597.98 130.688Q597.468 130.622 597.006 130.622Q595.653 130.622 594.465 131.365Q593.277 132.107 592.568 133.444Q591.858 134.78 591.858 136.562V146H588.954V128.312H591.33L591.66 131.546H591.792Q592.65 130.094 594.003 129.038Q595.356 127.982 597.204 127.982ZM617.301 137.123Q617.301 141.512 615.074 143.921Q612.846 146.33 609.051 146.33Q606.708 146.33 604.877 145.257Q603.045 144.185 601.989 142.123Q600.933 140.06 600.933 137.123Q600.933 132.734 603.144 130.358Q605.355 127.982 609.15 127.982Q611.559 127.982 613.391 129.055Q615.222 130.127 616.262 132.156Q617.301 134.186 617.301 137.123ZM603.936 137.123Q603.936 140.258 605.174 142.089Q606.411 143.921 609.117 143.921Q611.79 143.921 613.044 142.089Q614.298 140.258 614.298 137.123Q614.298 133.988 613.044 132.206Q611.79 130.424 609.084 130.424Q606.378 130.424 605.157 132.206Q603.936 133.988 603.936 137.123ZM636.672 128.312V146H634.296L633.867 143.657H633.735Q632.877 145.043 631.359 145.687Q629.841 146.33 628.125 146.33Q624.924 146.33 623.307 144.796Q621.69 143.261 621.69 139.895V128.312H624.627V139.697Q624.627 143.921 628.554 143.921Q631.491 143.921 632.63 142.271Q633.768 140.621 633.768 137.519V128.312ZM650.697 127.982Q653.964 127.982 655.961 130.259Q657.957 132.536 657.957 137.123Q657.957 141.644 655.961 143.987Q653.964 146.33 650.664 146.33Q648.618 146.33 647.282 145.555Q645.945 144.779 645.186 143.756H644.988Q645.054 144.317 645.12 145.175Q645.186 146.033 645.186 146.66V153.92H642.282V128.312H644.658L645.054 130.721H645.186Q645.978 129.566 647.265 128.774Q648.552 127.982 650.697 127.982ZM650.169 130.424Q647.463 130.424 646.358 131.942Q645.252 133.46 645.186 136.562V137.123Q645.186 140.39 646.259 142.155Q647.331 143.921 650.235 143.921Q651.852 143.921 652.892 143.03Q653.931 142.139 654.443 140.605Q654.954 139.07 654.954 137.09Q654.954 134.054 653.783 132.239Q652.611 130.424 650.169 130.424Z" fill="#5F6C7E" />
      </g>
    </svg>
  );
}
