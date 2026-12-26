import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Course } from '../types/course';
import { CourseImage } from './CourseImage';

interface CourseCardProps {
  course: Course;
  index: number;
  isLast: boolean;
  onRegister: (courseId: string, courseTitle: string, courseDate: string) => void;
}

export function CourseCard({ course, index, isLast, onRegister }: CourseCardProps) {
  const isImageRight = index % 2 === 1;

  const textContent = (
    <div className={isImageRight ? 'order-2 lg:order-1' : ''}>
      <span className="text-brand text-xs font-semibold tracking-widest uppercase mb-4 block">
        {course.level}
      </span>
      <h3 className="text-3xl font-bold text-slate-900 mb-6">{course.title}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8 text-sm text-slate-500">
        <div>
          <span className="font-semibold text-slate-700">Dato og tid:</span> {course.dateTime}
        </div>
        <div>
          <span className="font-semibold text-slate-700">Pris:</span> {course.price}
        </div>
        <div>
          <span className="font-semibold text-slate-700">Sted:</span> {course.location}
        </div>
        <div>
          <span className="font-semibold text-slate-700">Adresse:</span> {course.address}
        </div>
      </div>
      <p className="text-slate-600 mb-8 leading-relaxed whitespace-pre-line">
        {course.description}
      </p>
      {course.highlights.length > 0 && (
        <ul className="space-y-4 mb-10">
          {course.highlights.map((item, hIndex) => (
            <li key={`${course.id}-h-${hIndex}`} className="flex items-start gap-3">
              <div className="w-1.5 h-1.5 rounded-full bg-brand mt-2 shrink-0" />
              <p className="text-slate-600 font-medium">
                {item.title}: <span className="font-normal">{item.text}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={() => onRegister(course.id, course.title, course.dateTime)}
        className="bg-brand hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        Tilmeld <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );

  const imageContent = (
    <CourseImage
      src={course.imageUrl}
      alt={course.title}
      className={`rounded-3xl shadow-xl w-full aspect-video object-cover ${
        isImageRight ? 'order-1 lg:order-2' : ''
      }`}
    />
  );

  return (
    <div className={`grid lg:grid-cols-2 gap-16 items-center ${isLast ? '' : 'mb-32'}`}>
      {isImageRight ? (
        <>
          {textContent}
          {imageContent}
        </>
      ) : (
        <>
          {imageContent}
          {textContent}
        </>
      )}
    </div>
  );
}
