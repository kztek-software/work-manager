using System;
using System.Collections.ObjectModel;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Input;
using KztekWorkManagement.Mobile.Common;
using KztekWorkManagement.Mobile.Services;

namespace KztekWorkManagement.Mobile.ViewModels
{
    public sealed class WaveformBarItem : ObservableObject
    {
        private double _barHeight;

        public double BarHeight
        {
            get => _barHeight;
            set => SetProperty(ref _barHeight, value);
        }

        public WaveformBarItem(double barHeight)
        {
            _barHeight = barHeight;
        }
    }

    /// <summary>
    /// ViewModel cho AI Voice Sheet (thu âm 10s -> gọi /api/ai/voice-to-task -> xác nhận bản xem trước).
    /// </summary>
    public sealed class AiVoiceSheetViewModel : ObservableObject
    {
        private readonly IVoiceToTaskService _voiceService;
        private bool _isRecording;
        private bool _isAnalyzing;
        private int _elapsedSeconds;
        private string _transcript = string.Empty;
        private string _statusMessage = "Nhấn Ghi âm (tối đa 10 giây) hoặc nhập lệnh giọng nói tiếng Việt.";
        private bool _hasPreview;
        private string _draftTitle = string.Empty;
        private string _draftDescription = string.Empty;
        private string _draftPriority = "MEDIUM";
        private string _draftType = "TASK";
        private string _draftDueDateHint = string.Empty;
        private string _draftContactSummary = string.Empty;
        private string _providerBadge = "Sovereign LAN";

        public ObservableCollection<WaveformBarItem> WaveformBars { get; } = new();
        public ObservableCollection<string> DraftSubtasks { get; } = new();

        public event Action<VoiceTaskDraft>? TaskConfirmed;
        public event Action? SheetCancelled;

        public bool IsRecording
        {
            get => _isRecording;
            set
            {
                if (SetProperty(ref _isRecording, value))
                {
                    OnPropertyChanged(nameof(RecordButtonLabel));
                }
            }
        }

        public bool IsAnalyzing
        {
            get => _isAnalyzing;
            set => SetProperty(ref _isAnalyzing, value);
        }

        public int ElapsedSeconds
        {
            get => _elapsedSeconds;
            set
            {
                var clamped = Math.Clamp(value, 0, MaxDurationSeconds);
                if (SetProperty(ref _elapsedSeconds, clamped))
                {
                    OnPropertyChanged(nameof(DurationLabel));
                    UpdateWaveformBars(clamped);
                }
            }
        }

        public int MaxDurationSeconds => _voiceService.MaxDurationSeconds;
        public string DurationLabel => $"{ElapsedSeconds:D2}s / {MaxDurationSeconds:D2}s";
        public string RecordButtonLabel => IsRecording ? "Dừng ghi âm" : "Ghi âm 10s";

        public string Transcript
        {
            get => _transcript;
            set => SetProperty(ref _transcript, value);
        }

        public string StatusMessage
        {
            get => _statusMessage;
            set => SetProperty(ref _statusMessage, value);
        }

        public bool HasPreview
        {
            get => _hasPreview;
            set => SetProperty(ref _hasPreview, value);
        }

        public string DraftTitle
        {
            get => _draftTitle;
            set => SetProperty(ref _draftTitle, value);
        }

        public string DraftDescription
        {
            get => _draftDescription;
            set => SetProperty(ref _draftDescription, value);
        }

        public string DraftPriority
        {
            get => _draftPriority;
            set => SetProperty(ref _draftPriority, value);
        }

        public string DraftType
        {
            get => _draftType;
            set => SetProperty(ref _draftType, value);
        }

        public string DraftDueDateHint
        {
            get => _draftDueDateHint;
            set => SetProperty(ref _draftDueDateHint, value);
        }

        public string DraftContactSummary
        {
            get => _draftContactSummary;
            set => SetProperty(ref _draftContactSummary, value);
        }

        public string ProviderBadge
        {
            get => _providerBadge;
            set => SetProperty(ref _providerBadge, value);
        }

        public ICommand ToggleRecordCommand { get; }
        public ICommand AnalyzeCommand { get; }
        public ICommand ConfirmCreateCommand { get; }
        public ICommand CancelCommand { get; }

        public AiVoiceSheetViewModel(IVoiceToTaskService? voiceService = null)
        {
            _voiceService = voiceService ?? new VoiceToTaskService();

            ToggleRecordCommand = new RelayCommand(ToggleRecording);
            AnalyzeCommand = new RelayCommand(() => _ = AnalyzeAsync());
            ConfirmCreateCommand = new RelayCommand(ConfirmDraft);
            CancelCommand = new RelayCommand(Cancel);

            UpdateWaveformBars(0);
        }

        public void ToggleRecording()
        {
            if (IsRecording)
            {
                IsRecording = false;
                StatusMessage = $"Đã dừng ghi âm tại {ElapsedSeconds}s. Nhấn Phân tích AI để xem trước.";
                return;
            }

            ElapsedSeconds = 0;
            IsRecording = true;
            HasPreview = false;
            StatusMessage = "Đang thu âm giọng nói hiện trường (tối đa 10 giây)...";
        }

        public void TickRecordingSecond()
        {
            if (!IsRecording) return;

            if (ElapsedSeconds + 1 >= MaxDurationSeconds)
            {
                ElapsedSeconds = MaxDurationSeconds;
                IsRecording = false;
                StatusMessage = "Đã đạt giới hạn 10s. Đang sẵn sàng phân tích AI Voice-to-Task.";
            }
            else
            {
                ElapsedSeconds++;
            }
        }

        public async Task<VoiceToTaskPreviewResult?> AnalyzeAsync(string? projectId = null, CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(Transcript))
            {
                StatusMessage = "Vui lòng ghi âm hoặc nhập nội dung cần tạo việc trước khi phân tích.";
                return null;
            }

            IsRecording = false;
            IsAnalyzing = true;
            StatusMessage = "Đang gửi Sovereign AI bóc tách tiêu đề, độ ưu tiên và hạn chót...";

            try
            {
                var result = await _voiceService.AnalyzeVoiceAsync(Transcript, null, projectId, "audio/webm", ct).ConfigureAwait(false);
                ApplyPreview(result);
                return result;
            }
            catch (Exception ex)
            {
                StatusMessage = $"Không thể phân tích giọng nói: {ex.Message}";
                return null;
            }
            finally
            {
                IsAnalyzing = false;
            }
        }

        public void ApplyPreview(VoiceToTaskPreviewResult result)
        {
            var draft = result.TaskDraft;
            DraftTitle = draft.Title;
            DraftDescription = draft.Description;
            DraftPriority = draft.Priority;
            DraftType = draft.Type;
            DraftDueDateHint = string.IsNullOrWhiteSpace(draft.DueDateHint) ? "Chưa ấn định" : draft.DueDateHint;
            DraftContactSummary = string.IsNullOrWhiteSpace(draft.ContactName) && string.IsNullOrWhiteSpace(draft.ContactPhone)
                ? "Không có liên hệ đính kèm"
                : $"{draft.ContactName ?? "Liên hệ"} {draft.ContactPhone ?? string.Empty}".Trim();
            ProviderBadge = result.FallbackUsed ? "Heuristic Offline" : result.Provider;

            DraftSubtasks.Clear();
            foreach (var sub in draft.Subtasks)
            {
                DraftSubtasks.Add(sub);
            }

            HasPreview = true;
            StatusMessage = "Bản xem trước AI sẵn sàng — kiểm tra lại rồi nhấn Xác nhận tạo việc.";
        }

        public void ConfirmDraft()
        {
            if (!HasPreview || string.IsNullOrWhiteSpace(DraftTitle))
            {
                StatusMessage = "Chưa có bản xem trước hợp lệ để xác nhận.";
                return;
            }

            var subtasks = new string[DraftSubtasks.Count];
            DraftSubtasks.CopyTo(subtasks, 0);

            var confirmed = new VoiceTaskDraft(
                Title: DraftTitle.Trim(),
                Description: DraftDescription.Trim(),
                Priority: DraftPriority,
                Type: DraftType,
                ContactName: null,
                ContactPhone: null,
                DueDateHint: DraftDueDateHint == "Chưa ấn định" ? null : DraftDueDateHint,
                Subtasks: subtasks);

            TaskConfirmed?.Invoke(confirmed);
            StatusMessage = "Đã xác nhận tạo công việc từ giọng nói.";
        }

        public void Cancel()
        {
            IsRecording = false;
            HasPreview = false;
            SheetCancelled?.Invoke();
        }

        private void UpdateWaveformBars(int sec)
        {
            var samples = _voiceService.GenerateWaveformSamples(sec, 16);
            if (WaveformBars.Count != samples.Count)
            {
                WaveformBars.Clear();
                foreach (var s in samples)
                {
                    WaveformBars.Add(new WaveformBarItem(Math.Round(s * 40.0, 1)));
                }
                return;
            }

            for (var i = 0; i < samples.Count; i++)
            {
                WaveformBars[i].BarHeight = Math.Round(samples[i] * 40.0, 1);
            }
        }
    }
}
