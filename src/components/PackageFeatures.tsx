import React from 'react';
import {
  getHighlightColorBgClass,
  getHighlightIconComponent,
  usePackageHighlights,
} from '@/lib/packageHighlights';

interface PackageFeaturesProps {
  location?: 'home' | 'pacotes';
  className?: string;
}

const PackageFeatures = ({ location = 'home', className = 'mt-16' }: PackageFeaturesProps) => {
  const { data: config } = usePackageHighlights();

  if (!config || config.items.length === 0) {
    return null;
  }

  const shouldShow = location === 'pacotes' ? config.showOnPacotes : config.showOnHome;
  if (!shouldShow) {
    return null;
  }

  const itemWidthClass =
    config.items.length <= 2
      ? 'w-full sm:w-[calc(50%-12px)] max-w-xs'
      : config.items.length === 3
      ? 'w-full sm:w-[calc(50%-12px)] md:w-[calc(33.333%-16px)]'
      : config.items.length === 4
      ? 'w-[calc(50%-12px)] md:w-[calc(25%-18px)]'
      : 'w-[calc(50%-12px)] sm:w-[calc(33.333%-16px)] lg:w-[calc(20%-20px)]';

  return (
    <div className={`${className} text-center`}>
      <div className="bg-white rounded-xl p-6 md:p-8 shadow-lg border border-border/40">
        <h3 className="text-2xl font-bold text-gray-900 mb-6">
          {config.sectionTitle}
        </h3>
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-8">
          {config.items.map((item) => {
            const IconComponent = getHighlightIconComponent(item.icon);
            const bgClass = getHighlightColorBgClass(item.color);

            return (
              <div key={item.id} className={`${itemWidthClass} text-center`}>
                <div
                  className={`${bgClass} rounded-full p-3 w-16 h-16 mx-auto mb-3 flex items-center justify-center`}
                >
                  <IconComponent className="h-8 w-8 text-white" />
                </div>
                <p className="font-medium text-gray-900">{item.title}</p>
                {item.description && (
                  <p className="text-sm text-gray-600">{item.description}</p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default PackageFeatures;
