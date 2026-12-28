import React from 'react';
import {
  getHighlightColorBgClass,
  getHighlightIconComponent,
  usePackageHighlights,
} from '@/lib/packageHighlights';

const PackageFeatures = () => {
  const { data: config } = usePackageHighlights();

  if (!config || !config.visible || config.items.length === 0) {
    return null;
  }

  const gridColsClass =
    config.items.length === 1
      ? 'grid-cols-1 max-w-xs mx-auto'
      : config.items.length === 2
      ? 'sm:grid-cols-2 max-w-2xl mx-auto'
      : config.items.length === 3
      ? 'md:grid-cols-3'
      : config.items.length === 4
      ? 'sm:grid-cols-2 md:grid-cols-4'
      : 'sm:grid-cols-2 md:grid-cols-3';

  return (
    <div className="mt-16 text-center">
      <div className="bg-white rounded-xl p-8 shadow-lg">
        <h3 className="text-2xl font-bold text-gray-900 mb-6">
          {config.sectionTitle}
        </h3>
        <div className={`grid ${gridColsClass} gap-6`}>
          {config.items.map((item) => {
            const IconComponent = getHighlightIconComponent(item.icon);
            const bgClass = getHighlightColorBgClass(item.color);

            return (
              <div key={item.id} className="text-center">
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
