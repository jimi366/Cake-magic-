/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Star, Upload, Trash2, Camera, CheckCircle, MessageSquare, Sparkles } from 'lucide-react';
import { Review } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface ReviewsSectionProps {
  reviews: Review[];
  onAddReview: (review: Review) => void;
  showToast: (message: string, type: 'success' | 'info' | 'error') => void;
}

export default function ReviewsSection({
  reviews,
  onAddReview,
  showToast
}: ReviewsSectionProps) {
  // Add Review states
  const [name, setName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewImage, setReviewImage] = useState<string>('');
  const [uploadingImage, setUploadingImage] = useState(false);

  // Active filter
  const [activeStarsFilter, setActiveStarsFilter] = useState<number | null>(null);

  const averageRating = reviews.reduce((acc, r) => acc + r.rating, 0) / (reviews.length || 1);

  // Process optional review photographic uploads
  const handleReviewImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 3 * 1024 * 1024) {
        showToast('Image is too large. Max is 3MB', 'error');
        return;
      }
      setUploadingImage(true);
      const reader = new FileReader();
      reader.onload = () => {
        setReviewImage(reader.result as string);
        setUploadingImage(false);
        showToast('Cake picture attached successfully.', 'success');
      };
      reader.onerror = () => {
        setUploadingImage(false);
        showToast('Could not process cover page. Retry.', 'error');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !comment) {
      showToast('Please insert your name and descriptive remarks.', 'error');
      return;
    }

    const newRev: Review = {
      id: `rev-${Math.random().toString(36).substr(2, 9)}`,
      name,
      rating,
      comment,
      image: reviewImage || undefined,
      date: new Date().toISOString().split('T')[0],
      approved: true // Auto approved for testing but can filter in admin UI
    };

    onAddReview(newRev);

    // Reset controls
    setName('');
    setRating(5);
    setComment('');
    setReviewImage('');
    showToast('Alhamdulillah! Your lovely feedback is loaded.', 'success');
  };

  const filteredReviews = activeStarsFilter 
    ? reviews.filter(r => Math.round(r.rating) === activeStarsFilter)
    : reviews;

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col gap-10">
      {/* Metrics Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-gradient-to-br from-[#FFF8F2] to-white border border-[#F8D7DA] rounded-3xl p-6 sm:p-8 items-center">
        <div className="text-center md:border-r border-[#F8D7DA]/40 pb-4 md:pb-0">
          <h4 className="text-[10px] font-bold text-[#B76E79] uppercase tracking-widest">Average Taste Score</h4>
          <span className="text-4xl font-serif font-black text-[#B76E79] mt-1 block">
            {averageRating.toFixed(1)} / 5.0
          </span>
          <div className="flex items-center justify-center text-rose-500 gap-1.5 mt-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={`w-4 h-4 ${
                  i < Math.floor(averageRating) ? 'fill-[#B76E79] text-[#B76E79]' : 'text-[#F8D7DA] fill-[#F8D7DA]'
                }`}
              />
            ))}
          </div>
          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider mt-2">From {reviews.length} Verified Gojrans</p>
        </div>

        {/* Filter categories tabs */}
        <div className="flex flex-col gap-2 p-1 border-b md:border-b-0 md:border-r border-[#F8D7DA]/40 pb-4 md:pb-0">
          <h4 className="text-[10px] font-bold text-[#5C4D4D] uppercase tracking-widest text-center md:text-left">Filter Comments</h4>
          <div className="flex flex-wrap gap-1.5 justify-center md:justify-start">
            <button
              onClick={() => setActiveStarsFilter(null)}
              className={`px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wide cursor-pointer transition-all ${
                activeStarsFilter === null
                  ? 'bg-gradient-to-r from-[#B76E79] to-[#F4B6C2] text-white shadow-sm'
                  : 'bg-[#FFF8F2] hover:bg-[#F8D7DA]/45 text-[#B76E79]'
              }`}
            >
              All Feedback
            </button>
            {[5, 4, 3].map((star) => {
              const count = reviews.filter(r => Math.round(r.rating) === star).length;
              return (
                <button
                  key={star}
                  onClick={() => setActiveStarsFilter(star)}
                  className={`px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wide cursor-pointer transition-all flex items-center gap-1 ${
                    activeStarsFilter === star
                      ? 'bg-gradient-to-r from-[#B76E79] to-[#F4B6C2] text-white shadow-sm'
                      : 'bg-[#FFF8F2]/50 hover:bg-[#F8D7DA]/45 text-[#B76E79]'
                  }`}
                >
                  {star} Star{star > 1 ? 's' : ''} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Brand Promise Callout */}
        <div className="text-center md:text-left md:pl-4 space-y-1.5">
          <div className="flex items-center gap-1 bg-[#F8D7DA] px-3 py-1 rounded-full w-max mx-auto md:mx-0">
            <Sparkles className="w-3 h-3 text-[#B76E79]" />
            <span className="text-[10px] uppercase font-bold text-[#B76E79]">Pure Butter Magic</span>
          </div>
          <h5 className="text-xs font-bold text-[#5C4D4D]">Quality Guarantee</h5>
          <p className="text-[10.5px] text-[#5C4D4D]/80 leading-relaxed">
            We use zero artificial gels or chemical creams. KK bakes with real organic butter, imported chocolates, and organic flavor powders.
          </p>
        </div>
      </div>

      {/* Review List & Submit layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Write a comment module */}
        <div className="lg:col-span-5 bg-white border border-[#F8D7DA] rounded-3xl p-6 shadow-[0_8px_35px_rgba(183,110,121,0.02)] flex flex-col gap-4">
          <div>
            <h4 className="font-serif text-lg font-black text-[#B76E79] flex items-center gap-1">Add Sweet Review</h4>
            <p className="text-[11px] text-[#5C4D4D]/80">Share your sweet dessert experience with families in Gojra.</p>
          </div>

          <form onSubmit={handleReviewSubmit} className="space-y-4">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#B76E79]">My Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="E.g., Farwa Malik"
                className="p-3 text-xs border border-[#F8D7DA] rounded-xl bg-[#FFF8F2] focus:outline-none focus:border-[#B76E79] text-[#5C4D4D]"
              />
            </div>

            {/* Stars Selector */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#B76E79]">Taste/Design Rating</label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    onClick={() => setRating(star)}
                    className="p-1 cursor-pointer transform hover:scale-110 active:scale-95 transition-transform"
                  >
                    <Star
                      className={`w-6 h-6 ${
                        star <= rating
                          ? 'text-amber-400 fill-amber-400 filter drop-shadow-[0_2px_4px_rgba(251,191,36,0.15)]'
                          : 'text-zinc-200 fill-zinc-200'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#B76E79]">Feedback Comment</label>
              <textarea
                required
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Describe cake moisture, design, and timely delivery..."
                className="p-3 text-xs border border-[#F8D7DA] rounded-xl bg-[#FFF8F2] focus:outline-none focus:border-[#B76E79] text-[#5C4D4D] resize-none"
              />
            </div>

            {/* Optional Cake Photo upload */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#B76E79] flex justify-between">
                <span>Attach Cake Photo (Optional)</span>
                {reviewImage && (
                  <button
                    type="button"
                    onClick={() => setReviewImage('')}
                    className="text-[#B76E79] font-bold hover:underline"
                  >
                    Delete
                  </button>
                )}
              </label>

              {!reviewImage ? (
                <label className="border border-dashed border-[#F8D7DA] rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer hover:bg-[#FFF8F2] transition-colors">
                  <Camera className="w-5 h-5 text-[#B76E79]/80" />
                  <span className="text-[10px] text-zinc-400 mt-1 font-semibold">Upload Cake / Celebration Snapshot</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleReviewImageUpload}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="relative aspect-video rounded-xl overflow-hidden border border-[#F8D7DA] max-h-24">
                  <img src={reviewImage} alt="Cover" className="w-full h-full object-cover" />
                </div>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-[#B76E79] to-[#F4B6C2] text-white text-xs uppercase tracking-wider font-bold rounded-xl shadow-md transition-all cursor-pointer hover:shadow-lg hover:scale-101"
            >
              Post Feedback
            </button>
          </form>
        </div>

        {/* Display Testimonials Column */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex justify-between items-center px-1">
            <h4 className="text-[10px] font-bold text-[#B76E79] uppercase tracking-widest">Happy Customer Stories</h4>
            <span className="text-[10px] text-zinc-400 font-bold uppercase">Displaying {filteredReviews.length} Verified Reviews</span>
          </div>

          <AnimatePresence mode="popLayout">
            {filteredReviews.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="p-10 text-center border-2 border-dashed border-[#F8D7DA] rounded-3xl text-zinc-400"
              >
                No matching star comments found. Choose 'All Feedback' above to view full metrics!
              </motion.div>
            ) : (
              <div id="reviews-testimonial-shelf" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredReviews.map((rev) => (
                  <motion.div
                    key={rev.id}
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    className="bg-white border border-[#F8D7DA] rounded-3xl p-5 shadow-[0_10px_30px_rgba(183,110,121,0.01)] space-y-3.5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="text-xs font-serif font-black text-[#5C4D4D]">{rev.name}</h4>
                          <span className="text-[9px] text-[#B76E79] tracking-wider font-sans font-bold uppercase">{rev.date}</span>
                        </div>
                        <div className="flex text-amber-450 gap-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3 h-3 ${
                                i < Math.floor(rev.rating) ? 'text-amber-400 fill-amber-405' : 'text-zinc-200 fill-zinc-250'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      <p className="text-[11px] text-[#5C4D4D] italic leading-relaxed mt-2.5">
                        "{rev.comment}"
                      </p>
                    </div>

                    {rev.image && (
                      <div className="relative aspect-video rounded-xl overflow-hidden border border-[#F8D7DA] mt-2">
                        <img src={rev.image} alt="User upload" className="w-full h-full object-cover" />
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
