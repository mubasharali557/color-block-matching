using UnityEngine;

namespace BlockBurst.Audio
{
    /// <summary>
    /// Procedural Web-Audio-style synth SFX generator using AudioClip.Create.
    /// Zero external WAV dependencies so the Unity project runs cleanly out of the box.
    /// </summary>
    public sealed class ProceduralAudio : MonoBehaviour
    {
        private const int SampleRate = 44100;
        private AudioSource _source;
        private AudioClip _clickClip;
        private AudioClip _pickupClip;
        private AudioClip _placeClip;
        private AudioClip _clearClip;
        private AudioClip _hammerClip;
        private AudioClip _rewardClip;
        private AudioClip _gameOverClip;

        public bool SoundEnabled { get; set; } = true;

        private void Awake()
        {
            _source = gameObject.AddComponent<AudioSource>();
            _source.playOnAwake = false;

            _clickClip = SynthesizeGlide("sfx_click", 540f, 740f, 0.07f, 0.25f);
            _pickupClip = SynthesizeGlide("sfx_pickup", 420f, 620f, 0.08f, 0.25f);
            _placeClip = SynthesizeGlide("sfx_place", 210f, 120f, 0.09f, 0.35f);
            _clearClip = SynthesizeArpeggio("sfx_clear", new[] { 440f, 554.37f, 659.25f, 880f }, 0.055f, 0.22f);
            _hammerClip = SynthesizeGlide("sfx_hammer", 180f, 55f, 0.18f, 0.40f);
            _rewardClip = SynthesizeArpeggio("sfx_reward", new[] { 523.25f, 659.25f, 783.99f, 1046.5f }, 0.065f, 0.26f);
            _gameOverClip = SynthesizeArpeggio("sfx_gameover", new[] { 392f, 349.23f, 311.13f, 261.63f }, 0.10f, 0.24f);
        }

        public void PlayClick() => Play(_clickClip);
        public void PlayPickup() => Play(_pickupClip);
        public void PlayPlace() => Play(_placeClip);

        public void PlayClear(int combo = 1)
        {
            if (!SoundEnabled || _clearClip == null) return;
            _source.pitch = Mathf.Pow(1.05f, Mathf.Min(Mathf.Max(0, combo - 1), 6));
            _source.PlayOneShot(_clearClip, 0.85f);
        }

        public void PlayHammer() => Play(_hammerClip);
        public void PlayReward() => Play(_rewardClip);
        public void PlayGameOver() => Play(_gameOverClip);

        private void Play(AudioClip clip)
        {
            if (!SoundEnabled || clip == null) return;
            _source.pitch = 1f;
            _source.PlayOneShot(clip, 0.85f);
        }

        private static AudioClip SynthesizeGlide(string name, float startFreq, float endFreq, float duration, float amplitude)
        {
            int samples = Mathf.Max(1, Mathf.RoundToInt(SampleRate * duration));
            float[] data = new float[samples];
            float phase = 0f;

            for (int i = 0; i < samples; i++)
            {
                float t = (float)i / samples;
                float freq = Mathf.Lerp(startFreq, endFreq, t);
                phase += (2f * Mathf.PI * freq) / SampleRate;
                float env = Mathf.Sin(t * Mathf.PI);
                data[i] = Mathf.Sin(phase) * amplitude * env;
            }

            AudioClip clip = AudioClip.Create(name, samples, 1, SampleRate, false);
            clip.SetData(data, 0);
            return clip;
        }

        private static AudioClip SynthesizeArpeggio(string name, float[] freqs, float stepSec, float noteDur)
        {
            float totalDur = (freqs.Length - 1) * stepSec + noteDur;
            int totalSamples = Mathf.Max(1, Mathf.RoundToInt(SampleRate * totalDur));
            float[] data = new float[totalSamples];

            for (int n = 0; n < freqs.Length; n++)
            {
                int startSample = Mathf.RoundToInt(n * stepSec * SampleRate);
                int noteSamples = Mathf.RoundToInt(noteDur * SampleRate);
                float phase = 0f;

                for (int i = 0; i < noteSamples && startSample + i < totalSamples; i++)
                {
                    float t = (float)i / noteSamples;
                    phase += (2f * Mathf.PI * freqs[n]) / SampleRate;
                    float env = Mathf.Min(1f, t * 14f) * (1f - t);
                    data[startSample + i] += Mathf.Sin(phase) * 0.22f * env;
                }
            }

            AudioClip clip = AudioClip.Create(name, totalSamples, 1, SampleRate, false);
            clip.SetData(data, 0);
            return clip;
        }
    }
}

